from __future__ import annotations

from typing import List

from .engine import SimulationEngine
from .models import (
    AutoScalerType,
    BenchmarkRequest,
    BenchmarkResponse,
    BenchmarkResultItem,
    BenchmarkScenario,
    LoadBalancerType,
    SimulationConfig,
)

DEFAULT_BENCHMARK_SCENARIOS: List[BenchmarkScenario] = [
    BenchmarkScenario(
        name="Static + Round Robin",
        load_balancer=LoadBalancerType.ROUND_ROBIN,
        auto_scaler=AutoScalerType.STATIC,
    ),
    BenchmarkScenario(
        name="Reactive + Least Conn",
        load_balancer=LoadBalancerType.LEAST_CONNECTIONS,
        auto_scaler=AutoScalerType.REACTIVE_THRESHOLD,
    ),
    BenchmarkScenario(
        name="Predictive + P2C",
        load_balancer=LoadBalancerType.POWER_OF_TWO,
        auto_scaler=AutoScalerType.PREDICTIVE_FORECAST,
    ),
    BenchmarkScenario(
        name="Queue SLO + Least Latency",
        load_balancer=LoadBalancerType.LEAST_RESPONSE_TIME,
        auto_scaler=AutoScalerType.QUEUE_SLO,
    ),
    BenchmarkScenario(
        name="Hybrid Cost-Aware + Adaptive AI",
        load_balancer=LoadBalancerType.ADAPTIVE_SCORE,
        auto_scaler=AutoScalerType.HYBRID_COST_AWARE,
    ),
]


def run_benchmark_suite(req: BenchmarkRequest) -> BenchmarkResponse:
    scenarios = req.scenarios if req.scenarios else DEFAULT_BENCHMARK_SCENARIOS
    results: List[BenchmarkResultItem] = []

    for sc in scenarios:
        cfg = SimulationConfig(
            seed=req.seed,
            initial_nodes=req.initial_nodes,
            min_nodes=req.min_nodes,
            max_nodes=req.max_nodes,
            load_balancer=sc.load_balancer,
            auto_scaler=sc.auto_scaler,
            traffic_pattern=req.traffic_pattern,
            base_rps=req.base_rps,
            peak_rps=req.peak_rps,
            sla_latency_ms=req.sla_latency_ms,
        )
        engine = SimulationEngine(cfg)
        for _ in range(req.ticks):
            engine.step()

        hist = engine.history[1:]
        summary = engine.summary()

        avg_lat = sum(m.avg_latency_ms for m in hist) / max(1, len(hist))
        p95_lat = sum(m.p95_latency_ms for m in hist) / max(1, len(hist))
        p99_lat = sum(m.p99_latency_ms for m in hist) / max(1, len(hist))
        drop_pct = (
            (summary.total_dropped / summary.total_requests) * 100.0
            if summary.total_requests > 0
            else 0.0
        )

        results.append(
            BenchmarkResultItem(
                name=sc.name,
                load_balancer=sc.load_balancer,
                auto_scaler=sc.auto_scaler,
                sla_compliance_pct=summary.overall_sla_pct,
                avg_latency_ms=round(avg_lat, 1),
                p95_latency_ms=round(p95_lat, 1),
                p99_latency_ms=round(p99_lat, 1),
                drop_rate_pct=round(drop_pct, 2),
                total_cost_usd=round(summary.cumulative_cost_usd, 4),
                cost_per_1k_requests=round(summary.cost_per_1k_requests, 4),
                total_kwh=round(summary.cumulative_kwh, 4),
                scale_events=summary.scale_out_count + summary.scale_in_count,
                oscillation_index=summary.oscillation_index,
                latency_series=[m.p95_latency_ms for m in hist],
                rps_series=[m.incoming_rps for m in hist],
                node_count_series=[m.active_nodes + m.provisioning_nodes for m in hist],
                cpu_series=[m.avg_cpu_util for m in hist],
            )
        )

    return BenchmarkResponse(
        seed=req.seed,
        ticks=req.ticks,
        traffic_pattern=req.traffic_pattern,
        results=results,
    )
