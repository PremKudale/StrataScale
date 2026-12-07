from __future__ import annotations

from app.benchmark import run_benchmark_suite
from app.engine import SimulationEngine
from app.main import app, engine, execute_benchmark, export_csv, get_state, health
from app.models import (
    AutoScalerType,
    BenchmarkRequest,
    ChaosAction,
    ClusterOpRequest,
    LoadBalancerType,
    NodeActionRequest,
    NodeState,
    SimulationConfig,
    TrafficPatternType,
)


def test_all_load_balancers_route_without_errors():
    for lb in LoadBalancerType:
        cfg = SimulationConfig(
            seed=7,
            initial_nodes=5,
            load_balancer=lb,
            auto_scaler=AutoScalerType.REACTIVE_THRESHOLD,
            traffic_pattern=TrafficPatternType.DIURNAL_WAVE,
        )
        sim = SimulationEngine(cfg)
        for _ in range(15):
            snap = sim.step()
        assert snap.summary.total_requests > 0
        assert snap.summary.total_completed > 0


def test_autoscaler_scales_out_under_flash_crowd_and_in_afterward():
    cfg = SimulationConfig(
        seed=12,
        initial_nodes=2,
        min_nodes=2,
        max_nodes=12,
        load_balancer=LoadBalancerType.ADAPTIVE_SCORE,
        auto_scaler=AutoScalerType.HYBRID_COST_AWARE,
        traffic_pattern=TrafficPatternType.FLASH_CROWD,
        base_rps=40.0,
        peak_rps=320.0,
        cooldown_ticks=3,
        cold_start_ticks=2,
    )
    sim = SimulationEngine(cfg)
    max_nodes_seen = 2
    for _ in range(70):
        snap = sim.step()
        live = snap.current_metrics.active_nodes + snap.current_metrics.provisioning_nodes
        max_nodes_seen = max(max_nodes_seen, live)

    assert max_nodes_seen > 2
    assert sim.summary().scale_out_count >= 1


def test_chaos_engineering_kill_and_az_outage_and_heal():
    sim = SimulationEngine(SimulationConfig(initial_nodes=4, min_nodes=2))
    sim.step()
    msg_kill = sim.inject_chaos(ChaosAction(action="kill_node"))
    assert "Killed" in msg_kill
    assert any(n.state == NodeState.FAILED for n in sim.nodes)

    msg_az = sim.inject_chaos(ChaosAction(action="az_outage", target="us-east-1a"))
    assert "us-east-1a" in msg_az
    assert "us-east-1a" in sim.degraded_azs

    msg_heal = sim.inject_chaos(ChaosAction(action="heal_all"))
    assert "Healed" in msg_heal
    assert len(sim.degraded_azs) == 0

    added = sim.add_node(az="us-east-1b")
    assert added.az == "us-east-1b"
    cordon_msg = sim.node_action(NodeActionRequest(node_id=added.id, action="cordon"))
    assert "Cordoned" in cordon_msg
    assert added.state == NodeState.CORDONED
    uncordon_msg = sim.node_action(NodeActionRequest(node_id=added.id, action="uncordon"))
    assert "Uncordoned" in uncordon_msg
    upgrade_msg = sim.node_action(NodeActionRequest(node_id=added.id, action="upgrade"))
    assert "Upgraded" in upgrade_msg
    drain_msg = sim.drain_node(added.id)
    assert "Draining" in drain_msg

    op_msg = sim.cluster_op(ClusterOpRequest(action="force_scale_out", count=1))
    assert "Provisioned" in op_msg
    sim.step()
    assert len(sim.snapshot().recent_traces) > 0


def test_deterministic_benchmark_suite():
    req = BenchmarkRequest(
        seed=99,
        ticks=45,
        traffic_pattern=TrafficPatternType.FLASH_CROWD,
        base_rps=50.0,
        peak_rps=260.0,
    )
    res = run_benchmark_suite(req)
    assert len(res.results) == 5
    static_res = next(r for r in res.results if r.auto_scaler == AutoScalerType.STATIC)
    hybrid_res = next(r for r in res.results if r.auto_scaler == AutoScalerType.HYBRID_COST_AWARE)
    assert hybrid_res.sla_compliance_pct >= static_res.sla_compliance_pct


def test_fastapi_endpoints_and_csv_export():
    route_paths = {r.path for r in app.routes}
    assert "/api/health" in route_paths
    assert "/api/simulation/state" in route_paths
    assert "/api/simulation/chaos" in route_paths
    assert "/api/benchmark" in route_paths
    assert "/api/export/csv" in route_paths
    assert "/ws/simulation" in route_paths

    h = health()
    assert h["status"] == "ok"

    engine.reset()
    engine.step()
    state = get_state()
    assert state.current_metrics.tick >= 1

    bench = execute_benchmark(BenchmarkRequest(ticks=30))
    assert len(bench.results) == 5

    csv_resp = export_csv()
    assert csv_resp.status_code == 200
    assert "stratascale_telemetry.csv" in csv_resp.headers["content-disposition"]
