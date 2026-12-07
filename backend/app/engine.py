from __future__ import annotations

import math
import random
from typing import Dict, List, Optional, Set

from .autoscalers import AutoScaler, pick_nodes_to_drain
from .balancers import LoadBalancer
from .cluster import AVAILABILITY_ZONES, CloudNode
from .models import (
    ChaosAction,
    ClusterOpRequest,
    ClusterSummary,
    NodeActionRequest,
    NodeState,
    NodeTier,
    RequestTraceEntry,
    ScaleEvent,
    SimulationConfig,
    SimulationSnapshot,
    TickMetrics,
    TrafficFlowArc,
)
from .traffic import TrafficGenerator


class SimulationEngine:
    """Discrete-tick Cloud Load Balancing & Auto-Scaling Simulation Engine."""

    def __init__(self, config: Optional[SimulationConfig] = None) -> None:
        self.config: SimulationConfig = config or SimulationConfig()
        self.rng = random.Random(self.config.seed)
        self.traffic = TrafficGenerator(seed=self.config.seed)
        self.balancer = LoadBalancer(seed=self.config.seed)
        self.autoscaler = AutoScaler()

        self.running: bool = False
        self.paused: bool = False
        self.tick: int = 0
        self.sim_time_sec: float = 0.0
        self.next_node_idx: int = 1
        self.nodes: List[CloudNode] = []
        self.degraded_azs: Set[str] = set()

        self.history: List[TickMetrics] = []
        self.events: List[ScaleEvent] = []
        self.traces: List[RequestTraceEntry] = []
        self.last_flow_arcs: List[TrafficFlowArc] = []

        self.total_requests: int = 0
        self.total_completed: int = 0
        self.total_dropped: int = 0
        self.total_sla_violations: int = 0
        self.cumulative_cost_usd: float = 0.0
        self.cumulative_kwh: float = 0.0
        self.scale_out_count: int = 0
        self.scale_in_count: int = 0
        self._last_scale_direction: int = 0
        self._oscillation_flips: int = 0

        self.reset(self.config)

    def reset(self, config: Optional[SimulationConfig] = None) -> SimulationSnapshot:
        if config is not None:
            self.config = config
        self.rng = random.Random(self.config.seed)
        self.traffic = TrafficGenerator(seed=self.config.seed)
        self.balancer.reset(seed=self.config.seed)
        self.autoscaler.reset()

        self.tick = 0
        self.sim_time_sec = 0.0
        self.next_node_idx = 1
        self.nodes = []
        self.degraded_azs.clear()
        self.history = []
        self.events = []
        self.traces = []
        self.last_flow_arcs = []

        self.total_requests = 0
        self.total_completed = 0
        self.total_dropped = 0
        self.total_sla_violations = 0
        self.cumulative_cost_usd = 0.0
        self.cumulative_kwh = 0.0
        self.scale_out_count = 0
        self.scale_in_count = 0
        self._last_scale_direction = 0
        self._oscillation_flips = 0

        tiers = [self.config.default_tier, NodeTier.COMPUTE, NodeTier.HIGH_PERF, NodeTier.MICRO]
        for i in range(self.config.initial_nodes):
            az = AVAILABILITY_ZONES[i % len(AVAILABILITY_ZONES)]
            tier = self.config.default_tier if i % 3 != 2 else tiers[i % len(tiers)]
            node = CloudNode.create(self.next_node_idx, tier=tier, az=az, boot_ticks=0)
            self.next_node_idx += 1
            self.nodes.append(node)

        initial_metric = TickMetrics(
            tick=0,
            sim_time_sec=0.0,
            incoming_rps=self.config.base_rps,
            predicted_rps=self.config.base_rps,
            processed_rps=self.config.base_rps,
            dropped_rps=0.0,
            avg_latency_ms=18.0,
            p95_latency_ms=24.0,
            p99_latency_ms=28.0,
            avg_cpu_util=8.0,
            avg_mem_util=12.0,
            active_nodes=len(self.nodes),
            provisioning_nodes=0,
            draining_nodes=0,
            failed_nodes=0,
            total_queue_depth=0,
            sla_compliance_pct=100.0,
            hourly_cost_rate=round(sum(n.hourly_cost for n in self.nodes), 4),
            cumulative_cost_usd=0.0,
            power_kw=round(sum(n.power_watts for n in self.nodes) / 1000.0, 3),
            cumulative_kwh=0.0,
        )
        self.history.append(initial_metric)
        return self.snapshot()

    def update_config_live(self, new_config: SimulationConfig) -> None:
        self.config = new_config

    def _pick_balanced_az(self) -> str:
        healthy_azs = [az for az in AVAILABILITY_ZONES if az not in self.degraded_azs] or AVAILABILITY_ZONES
        counts: Dict[str, int] = {az: 0 for az in healthy_azs}
        for n in self.nodes:
            if n.az in counts and n.state not in (NodeState.FAILED, NodeState.DRAINING):
                counts[n.az] += 1
        return min(healthy_azs, key=lambda az: counts[az])

    def _record_event(self, action: str, delta: int, reason: str) -> None:
        live_count = sum(
            1 for n in self.nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED, NodeState.PROVISIONING)
        )
        self.events.append(
            ScaleEvent(
                tick=self.tick,
                timestamp_sim=f"T+{self.sim_time_sec:05.1f}s",
                action=action,  # type: ignore[arg-type]
                delta=delta,
                reason=reason,
                nodes_after=live_count,
            )
        )
        if len(self.events) > 80:
            self.events = self.events[-80:]

    def add_node(
        self,
        tier: Optional[NodeTier] = None,
        boot_ticks: Optional[int] = None,
        az: Optional[str] = None,
    ) -> CloudNode:
        chosen_az = az if az in AVAILABILITY_ZONES else self._pick_balanced_az()
        chosen_tier = tier or self.config.default_tier
        delay = self.config.cold_start_ticks if boot_ticks is None else boot_ticks
        node = CloudNode.create(self.next_node_idx, tier=chosen_tier, az=chosen_az, boot_ticks=delay)
        if chosen_az in self.degraded_azs:
            node.network_penalty_ms = 95.0
        self.next_node_idx += 1
        self.nodes.append(node)
        return node

    def drain_node(self, node_id: str) -> str:
        target = next((n for n in self.nodes if n.id == node_id), None)
        if not target:
            return f"Node {node_id} not found"
        if target.state == NodeState.FAILED:
            return f"{target.name} is failed"
        if target.state == NodeState.DRAINING:
            return f"{target.name} already draining"
        target.state = NodeState.DRAINING
        self._record_event("scale_in", -1, f"Manual graceful drain initiated on {target.name} ({target.az})")
        return f"Draining {target.name}"

    def node_action(self, payload: NodeActionRequest) -> str:
        target = next((n for n in self.nodes if n.id == payload.node_id), None)
        if not target:
            return f"Node {payload.node_id} not found"

        if payload.action == "drain":
            return self.drain_node(payload.node_id)

        if payload.action == "cordon":
            if target.state in (NodeState.FAILED, NodeState.DRAINING):
                return f"Cannot cordon {target.name} in {target.state.value} state"
            target.state = NodeState.CORDONED
            self._record_event("scale_in", 0, f"Cordoned {target.name} (traffic paused, active jobs draining)")
            return f"Cordoned {target.name}"

        if payload.action == "uncordon":
            if target.state == NodeState.CORDONED:
                target.state = NodeState.HEALTHY
                self._record_event("self_heal", 0, f"Uncordoned {target.name} (accepting traffic)")
                return f"Uncordoned {target.name}"
            return f"{target.name} is not cordoned"

        if payload.action == "upgrade":
            if target.upgrade_tier():
                self._record_event(
                    "scale_out",
                    0,
                    f"Vertical upgrade: {target.name} -> {target.tier.value} ({target.vcpu} vCPU)",
                )
                return f"Upgraded {target.name} to {target.tier.value}"
            return f"{target.name} is already at max tier ({target.tier.value})"

        if payload.action == "stress":
            target.stress_ticks = 12
            self._record_event("spike_injected", 0, f"Noisy-neighbor stress injected on {target.name} for 12t")
            return f"Stressed {target.name} (+42% CPU load)"

        if payload.action == "revive":
            target.state = NodeState.HEALTHY
            target.health_score = 100.0
            target.stress_ticks = 0
            self._record_event("self_heal", 1, f"Manually revived {target.name}")
            return f"Revived {target.name}"

        return "Unknown node action"

    def cluster_op(self, payload: ClusterOpRequest) -> str:
        if payload.action == "force_scale_out":
            routable = len(
                [n for n in self.nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED, NodeState.PROVISIONING)]
            )
            add_count = min(payload.count, max(0, self.config.max_nodes - routable))
            for _ in range(add_count):
                self.add_node()
            if add_count > 0:
                self.scale_out_count += 1
                self._record_event("scale_out", add_count, f"Operator manual scale-out (+{add_count} nodes)")
                return f"Provisioned +{add_count} nodes"
            return f"Already at max_nodes={self.config.max_nodes}"

        if payload.action == "force_scale_in":
            victims = pick_nodes_to_drain(self.nodes, payload.count, self.config.min_nodes)
            for v in victims:
                v.state = NodeState.DRAINING
            if victims:
                self.scale_in_count += 1
                self._record_event("scale_in", -len(victims), f"Operator manual scale-in (-{len(victims)} nodes)")
                return f"Draining {len(victims)} idle node(s)"
            return f"Cannot go below min_nodes={self.config.min_nodes}"

        if payload.action == "rebalance_az":
            live = [n for n in self.nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED)]
            for i, node in enumerate(live):
                node.az = AVAILABILITY_ZONES[i % len(AVAILABILITY_ZONES)]
                node.network_penalty_ms = 110.0 if node.az in self.degraded_azs else 0.0
            self._record_event("self_heal", 0, f"Rebalanced {len(live)} nodes evenly across 3 AZs")
            return f"Rebalanced {len(live)} nodes across 3 AZs"

        if payload.action == "flush_queues":
            flushed = 0
            for n in self.nodes:
                flushed += len(n.queued_work)
                n.queued_work.clear()
            self._record_event("spike_injected", 0, f"Operator flushed {flushed} queued requests")
            return f"Flushed {flushed} queued requests"

        if payload.action == "send_burst":
            extra = max(240.0, self.config.base_rps * 4.0)
            self.traffic.trigger_burst(extra_rps=extra, duration_ticks=14)
            self._record_event("spike_injected", 0, f"Instant burst wave +{extra:.0f} RPS for 14 ticks")
            return f"Sent +{extra:.0f} RPS instant burst"

        return "Unknown cluster op"

    def inject_chaos(self, payload: ChaosAction) -> str:
        if payload.action == "kill_node":
            candidates = [
                n for n in self.nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED, NodeState.PROVISIONING)
            ]
            if not candidates:
                return "No live nodes to kill"
            target_node = (
                next((n for n in candidates if n.id == payload.target), None)
                if payload.target
                else self.rng.choice(candidates)
            )
            if not target_node:
                return f"Target node {payload.target} not found"
            target_node.state = NodeState.FAILED
            self._record_event("chaos_kill", -1, f"Chaos fault killed {target_node.name} ({target_node.az})")
            return f"Killed {target_node.name}"

        if payload.action == "az_outage":
            az = payload.target if payload.target in AVAILABILITY_ZONES else self.rng.choice(AVAILABILITY_ZONES)
            self.degraded_azs.add(az)
            affected = 0
            for n in self.nodes:
                if n.az == az and n.state != NodeState.FAILED:
                    n.network_penalty_ms = 110.0
                    affected += 1
            self._record_event("az_outage", 0, f"AZ impairment on {az} (+110ms RTT across {affected} nodes)")
            return f"Degraded AZ {az}"

        if payload.action == "recover_az":
            az = payload.target
            if az and az in self.degraded_azs:
                self.degraded_azs.discard(az)
                for n in self.nodes:
                    if n.az == az:
                        n.network_penalty_ms = 0.0
                self._record_event("az_recover", 0, f"AZ {az} network recovered")
                return f"Recovered {az}"
            self.degraded_azs.clear()
            for n in self.nodes:
                n.network_penalty_ms = 0.0
            self._record_event("az_recover", 0, "All AZ network paths recovered")
            return "Recovered all AZs"

        if payload.action == "inject_spike":
            extra = self.config.base_rps * payload.magnitude
            self.traffic.trigger_burst(extra_rps=extra, duration_ticks=14)
            self._record_event("spike_injected", 0, f"Manual flash burst +{extra:.0f} RPS for 14 ticks")
            return f"Injected +{extra:.0f} RPS burst"

        if payload.action == "heal_all":
            self.degraded_azs.clear()
            repaired = 0
            for n in self.nodes:
                n.network_penalty_ms = 0.0
                if n.state == NodeState.FAILED:
                    n.state = NodeState.HEALTHY
                    n.health_score = 100.0
                    repaired += 1
            self._record_event("self_heal", repaired, f"Restored {repaired} failed nodes and cleared AZ faults")
            return f"Healed {repaired} nodes"

        return "Unknown chaos action"

    def step(self) -> SimulationSnapshot:
        self.tick += 1
        tick_sec = 1.0
        self.sim_time_sec += tick_sec

        for n in self.nodes:
            n.reset_tick_counters()

        incoming_rps = self.traffic.target_rps(
            tick=self.tick,
            pattern=self.config.traffic_pattern,
            base_rps=self.config.base_rps,
            peak_rps=self.config.peak_rps,
            manual_override=self.config.manual_rps_override,
        )
        requests = self.traffic.generate_requests(
            self.tick, incoming_rps, tick_sec, profile_mode=self.config.workload_profile
        )
        self.total_requests += len(requests)

        tick_traces: List[RequestTraceEntry] = []

        for req in requests:
            target = self.balancer.select_node(self.nodes, self.config.load_balancer)
            if target is None:
                self.total_dropped += 1
                if len(tick_traces) < 6:
                    tick_traces.append(
                        RequestTraceEntry(
                            req_id=req.req_id,
                            tick=self.tick,
                            profile=req.profile,
                            node_name="no-healthy-node",
                            az="edge",
                            latency_ms=0.0,
                            status="503 SHED",
                        )
                    )
            else:
                accepted = target.enqueue_request(req, self.rng)
                if not accepted:
                    self.total_dropped += 1
                    if len(tick_traces) < 6:
                        tick_traces.append(
                            RequestTraceEntry(
                                req_id=req.req_id,
                                tick=self.tick,
                                profile=req.profile,
                                node_name=target.name,
                                az=target.az,
                                latency_ms=0.0,
                                status="503 SHED",
                            )
                        )

        all_latencies: List[float] = []
        for n in self.nodes:
            completed = n.step_tick(self.tick, tick_sec, self.rng)
            all_latencies.extend(completed)
            for req_id, profile, lat in n.recent_completed_info[:2]:
                if len(tick_traces) < 10:
                    tick_traces.append(
                        RequestTraceEntry(
                            req_id=req_id,
                            tick=self.tick,
                            profile=profile,
                            node_name=n.name,
                            az=n.az,
                            latency_ms=round(lat, 1),
                            status="SLA BREACH" if lat > self.config.sla_latency_ms else "200 OK",
                        )
                    )

        if tick_traces:
            self.traces.extend(tick_traces)
            if len(self.traces) > 60:
                self.traces = self.traces[-60:]

        self.total_completed += len(all_latencies)
        tick_sla_violations = sum(1 for lat in all_latencies if lat > self.config.sla_latency_ms)
        self.total_sla_violations += tick_sla_violations

        surviving: List[CloudNode] = []
        for n in self.nodes:
            if n.state == NodeState.DRAINING and len(n.active_work) == 0 and len(n.queued_work) == 0:
                continue
            surviving.append(n)
        self.nodes = surviving

        live_nodes = [
            n for n in self.nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED, NodeState.PROVISIONING)
        ]
        if len(live_nodes) < self.config.min_nodes:
            needed = self.config.min_nodes - len(live_nodes)
            for _ in range(needed):
                self.add_node()
            self._record_event("self_heal", needed, f"Auto-repaired +{needed} node(s) to maintain min={self.config.min_nodes}")

        failed_nodes = [n for n in self.nodes if n.state == NodeState.FAILED]
        if len(failed_nodes) > 3:
            self.nodes.remove(failed_nodes[0])

        if all_latencies:
            sorted_lat = sorted(all_latencies)
            avg_lat = sum(sorted_lat) / len(sorted_lat)
            p95_lat = sorted_lat[min(len(sorted_lat) - 1, int(math.floor(0.95 * len(sorted_lat))))]
            p99_lat = sorted_lat[min(len(sorted_lat) - 1, int(math.floor(0.99 * len(sorted_lat))))]
        else:
            healthy_lats = [n.ewma_latency_ms for n in self.nodes if n.is_routable()]
            avg_lat = sum(healthy_lats) / len(healthy_lats) if healthy_lats else self.config.sla_latency_ms
            p95_lat = avg_lat * 1.25
            p99_lat = avg_lat * 1.45

        tick_dropped = sum(n.recent_dropped for n in self.nodes) + (
            0 if any(n.is_routable() for n in self.nodes) else len(requests)
        )
        tick_total_outcomes = len(all_latencies) + tick_dropped
        if tick_total_outcomes > 0:
            compliant = len(all_latencies) - tick_sla_violations
            tick_sla_pct = (compliant / tick_total_outcomes) * 100.0
        else:
            tick_sla_pct = 100.0

        decision = self.autoscaler.evaluate(
            tick=self.tick,
            observed_rps=float(len(requests)) / tick_sec,
            p95_latency_ms=p95_lat,
            nodes=self.nodes,
            config=self.config,
        )

        if decision.delta > 0:
            for _ in range(decision.delta):
                self.add_node()
            self.scale_out_count += 1
            if self._last_scale_direction == -1:
                self._oscillation_flips += 1
            self._last_scale_direction = 1
            self._record_event("scale_out", decision.delta, decision.reason)
        elif decision.delta < 0:
            to_drain = pick_nodes_to_drain(self.nodes, abs(decision.delta), self.config.min_nodes)
            if to_drain:
                for node in to_drain:
                    node.state = NodeState.DRAINING
                self.scale_in_count += 1
                if self._last_scale_direction == 1:
                    self._oscillation_flips += 1
                self._last_scale_direction = -1
                self._record_event("scale_in", -len(to_drain), decision.reason)

        routable = [n for n in self.nodes if n.is_routable()]
        hourly_cost_rate = sum(n.hourly_cost for n in self.nodes if n.state != NodeState.FAILED)
        tick_cost = hourly_cost_rate * (tick_sec / 3600.0)
        self.cumulative_cost_usd += tick_cost

        power_kw = sum(n.power_watts for n in self.nodes) / 1000.0
        tick_kwh = power_kw * (tick_sec / 3600.0)
        self.cumulative_kwh += tick_kwh

        avg_cpu = (sum(n.cpu_util for n in routable) / len(routable)) if routable else 0.0
        avg_mem = (sum(n.mem_util for n in routable) / len(routable)) if routable else 0.0
        total_queue = sum(len(n.queued_work) for n in self.nodes)

        metric = TickMetrics(
            tick=self.tick,
            sim_time_sec=round(self.sim_time_sec, 1),
            incoming_rps=round(float(len(requests)) / tick_sec, 1),
            predicted_rps=round(decision.predicted_rps, 1),
            processed_rps=round(float(len(all_latencies)) / tick_sec, 1),
            dropped_rps=round(float(tick_dropped) / tick_sec, 1),
            avg_latency_ms=round(avg_lat, 1),
            p95_latency_ms=round(p95_lat, 1),
            p99_latency_ms=round(p99_lat, 1),
            avg_cpu_util=round(avg_cpu, 1),
            avg_mem_util=round(avg_mem, 1),
            active_nodes=len(routable),
            provisioning_nodes=sum(1 for n in self.nodes if n.state == NodeState.PROVISIONING),
            draining_nodes=sum(1 for n in self.nodes if n.state == NodeState.DRAINING),
            failed_nodes=sum(1 for n in self.nodes if n.state == NodeState.FAILED),
            total_queue_depth=total_queue,
            sla_compliance_pct=round(tick_sla_pct, 1),
            hourly_cost_rate=round(hourly_cost_rate, 4),
            cumulative_cost_usd=round(self.cumulative_cost_usd, 5),
            power_kw=round(power_kw, 3),
            cumulative_kwh=round(self.cumulative_kwh, 5),
        )
        self.history.append(metric)
        if len(self.history) > 180:
            self.history = self.history[-180:]

        self.last_flow_arcs = [
            TrafficFlowArc(
                node_id=n.id,
                requests_routed=n.recent_routed,
                avg_latency_ms=round(n.ewma_latency_ms, 1),
                dropped=n.recent_dropped,
            )
            for n in self.nodes
            if n.recent_routed > 0 or n.state != NodeState.FAILED
        ]

        return self.snapshot()

    def summary(self) -> ClusterSummary:
        total_outcomes = self.total_completed + self.total_dropped
        if total_outcomes > 0:
            compliant = max(0, self.total_completed - self.total_sla_violations)
            overall_sla = (compliant / total_outcomes) * 100.0
        else:
            overall_sla = 100.0

        cost_per_1k = (
            (self.cumulative_cost_usd / (self.total_completed / 1000.0))
            if self.total_completed > 0
            else 0.0
        )
        total_scale = self.scale_out_count + self.scale_in_count
        osc_idx = (self._oscillation_flips / total_scale) if total_scale > 0 else 0.0

        return ClusterSummary(
            total_requests=self.total_requests,
            total_completed=self.total_completed,
            total_dropped=self.total_dropped,
            total_sla_violations=self.total_sla_violations,
            overall_sla_pct=round(overall_sla, 2),
            cumulative_cost_usd=round(self.cumulative_cost_usd, 5),
            cost_per_1k_requests=round(cost_per_1k, 5),
            cumulative_kwh=round(self.cumulative_kwh, 5),
            scale_out_count=self.scale_out_count,
            scale_in_count=self.scale_in_count,
            oscillation_index=round(osc_idx, 3),
        )

    def snapshot(self) -> SimulationSnapshot:
        return SimulationSnapshot(
            running=self.running,
            paused=self.paused,
            config=self.config,
            current_metrics=self.history[-1],
            summary=self.summary(),
            nodes=[n.to_snapshot() for n in self.nodes],
            flow_arcs=self.last_flow_arcs,
            recent_events=list(reversed(self.events[-25:])),
            recent_traces=list(reversed(self.traces[-40:])),
            history=self.history,
            degraded_azs=sorted(self.degraded_azs),
        )
