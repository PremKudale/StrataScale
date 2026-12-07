from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List
import math
import random

from .models import NodeSnapshot, NodeState, NodeTier

AVAILABILITY_ZONES = ["us-east-1a", "us-east-1b", "us-east-1c"]

TIER_SPECS: Dict[NodeTier, Dict] = {
    NodeTier.MICRO: {
        "vcpu": 2,
        "memory_gb": 4,
        "max_concurrency": 14,
        "queue_capacity": 28,
        "base_service_ms": 28.0,
        "hourly_cost": 0.042,
        "idle_watts": 35.0,
        "peak_watts": 95.0,
        "boot_factor": 0.8,
    },
    NodeTier.COMPUTE: {
        "vcpu": 4,
        "memory_gb": 8,
        "max_concurrency": 32,
        "queue_capacity": 64,
        "base_service_ms": 18.0,
        "hourly_cost": 0.136,
        "idle_watts": 65.0,
        "peak_watts": 190.0,
        "boot_factor": 1.0,
    },
    NodeTier.MEMORY: {
        "vcpu": 4,
        "memory_gb": 32,
        "max_concurrency": 28,
        "queue_capacity": 72,
        "base_service_ms": 20.0,
        "hourly_cost": 0.212,
        "idle_watts": 75.0,
        "peak_watts": 215.0,
        "boot_factor": 1.1,
    },
    NodeTier.HIGH_PERF: {
        "vcpu": 8,
        "memory_gb": 16,
        "max_concurrency": 68,
        "queue_capacity": 120,
        "base_service_ms": 11.0,
        "hourly_cost": 0.272,
        "idle_watts": 95.0,
        "peak_watts": 310.0,
        "boot_factor": 1.2,
    },
}


@dataclass
class RequestWorkItem:
    cpu_cost: float
    mem_cost: float
    remaining_ticks: int
    arrival_tick: int
    base_latency_ms: float
    profile: str = "web_api"
    req_id: str = "REQ-000"


@dataclass
class CloudNode:
    id: str
    name: str
    az: str
    tier: NodeTier
    state: NodeState
    vcpu: int
    memory_gb: int
    max_concurrency: int
    queue_capacity: int
    base_service_ms: float
    hourly_cost: float
    idle_watts: float
    peak_watts: float
    boot_remaining_ticks: int = 0
    network_penalty_ms: float = 0.0

    active_work: List[RequestWorkItem] = field(default_factory=list)
    queued_work: List[RequestWorkItem] = field(default_factory=list)
    cpu_util: float = 4.0
    mem_util: float = 12.0
    ewma_latency_ms: float = 20.0
    p95_latency_ms: float = 25.0
    requests_served: int = 0
    requests_dropped: int = 0
    recent_routed: int = 0
    recent_dropped: int = 0
    recent_latencies: List[float] = field(default_factory=list)
    health_score: float = 100.0
    power_watts: float = 65.0
    ticks_idle: int = 0
    stress_ticks: int = 0
    recent_completed_info: List[tuple] = field(default_factory=list)

    @classmethod
    def create(
        cls,
        node_idx: int,
        tier: NodeTier,
        az: str,
        boot_ticks: int = 0,
    ) -> "CloudNode":
        spec = TIER_SPECS[tier]
        scaled_boot = max(0, int(round(boot_ticks * spec["boot_factor"]))) if boot_ticks > 0 else 0
        state = NodeState.PROVISIONING if scaled_boot > 0 else NodeState.HEALTHY
        node_id = f"node-{node_idx:03d}"
        name = f"{tier.value.split('-')[0]}-{az.split('-')[-1]}-{node_idx:02d}"
        return cls(
            id=node_id,
            name=name,
            az=az,
            tier=tier,
            state=state,
            vcpu=spec["vcpu"],
            memory_gb=spec["memory_gb"],
            max_concurrency=spec["max_concurrency"],
            queue_capacity=spec["queue_capacity"],
            base_service_ms=spec["base_service_ms"],
            hourly_cost=spec["hourly_cost"],
            idle_watts=spec["idle_watts"],
            peak_watts=spec["peak_watts"],
            boot_remaining_ticks=scaled_boot,
            ewma_latency_ms=spec["base_service_ms"],
            p95_latency_ms=spec["base_service_ms"] * 1.25,
            power_watts=spec["idle_watts"],
        )

    def is_routable(self) -> bool:
        return self.state in (NodeState.HEALTHY, NodeState.OVERLOADED)

    def current_load_ratio(self) -> float:
        total = len(self.active_work) + len(self.queued_work)
        return total / max(1, self.max_concurrency)

    def enqueue_request(self, req: RequestWorkItem, rng: random.Random) -> bool:
        self.recent_routed += 1
        if not self.is_routable():
            self.requests_dropped += 1
            self.recent_dropped += 1
            return False

        if len(self.active_work) < self.max_concurrency:
            self.active_work.append(req)
            return True

        if len(self.queued_work) < self.queue_capacity:
            self.queued_work.append(req)
            return True

        self.requests_dropped += 1
        self.recent_dropped += 1
        return False

    def step_tick(self, current_tick: int, tick_sec: float, rng: random.Random) -> List[float]:
        self.recent_latencies.clear()
        self.recent_completed_info.clear()

        if self.state == NodeState.FAILED:
            self.cpu_util = 0.0
            self.mem_util = 0.0
            self.power_watts = 0.0
            self.health_score = 0.0
            self.stress_ticks = 0
            dropped_now = len(self.active_work) + len(self.queued_work)
            self.requests_dropped += dropped_now
            self.recent_dropped += dropped_now
            self.active_work.clear()
            self.queued_work.clear()
            return []

        if self.state == NodeState.PROVISIONING:
            self.boot_remaining_ticks -= 1
            self.cpu_util = 18.0 + rng.uniform(-3.0, 5.0)
            self.mem_util = 22.0
            self.power_watts = self.idle_watts * 1.15
            self.health_score = 60.0
            if self.boot_remaining_ticks <= 0:
                self.boot_remaining_ticks = 0
                self.state = NodeState.HEALTHY
                self.health_score = 100.0
            return []

        while self.queued_work and len(self.active_work) < self.max_concurrency:
            self.active_work.append(self.queued_work.pop(0))

        raw_cpu = sum(item.cpu_cost for item in self.active_work)
        raw_mem = sum(item.mem_cost for item in self.active_work) + 0.35 * sum(
            item.mem_cost for item in self.queued_work
        )

        stress_cpu_bonus = 42.0 if self.stress_ticks > 0 else 0.0
        stress_lat_bonus = 65.0 if self.stress_ticks > 0 else 0.0
        if self.stress_ticks > 0:
            self.stress_ticks -= 1

        target_cpu = min(100.0, 4.5 + stress_cpu_bonus + (raw_cpu / (self.vcpu * 18.0)) * 100.0)
        target_mem = min(100.0, 11.0 + (raw_mem / (self.memory_gb * 14.0)) * 100.0)

        self.cpu_util = max(2.0, min(100.0, 0.35 * self.cpu_util + 0.65 * target_cpu))
        self.mem_util = max(8.0, min(100.0, 0.40 * self.mem_util + 0.60 * target_mem))

        load_factor = len(self.active_work) / max(1, self.max_concurrency)
        queue_factor = len(self.queued_work) / max(1, self.queue_capacity)
        if load_factor < 0.70:
            contention_mult = 1.0 + 0.45 * load_factor
        else:
            excess = load_factor - 0.70
            contention_mult = 1.315 + (excess ** 1.65) * 8.5

        queue_wait_ms = len(self.queued_work) * (self.base_service_ms / max(1.0, self.vcpu * 0.75)) * 1.35

        still_running: List[RequestWorkItem] = []
        completed_latencies: List[float] = []

        for item in self.active_work:
            item.remaining_ticks -= 1
            if item.remaining_ticks <= 0:
                ticks_waited = max(0, current_tick - item.arrival_tick)
                service_ms = (
                    item.base_latency_ms * (self.base_service_ms / 18.0) * contention_mult
                    + queue_wait_ms * 0.45
                    + ticks_waited * (tick_sec * 180.0)
                    + self.network_penalty_ms
                    + stress_lat_bonus
                    + rng.uniform(-2.0, 4.5)
                )
                service_ms = max(4.0, service_ms)
                completed_latencies.append(service_ms)
                self.recent_completed_info.append((item.req_id, item.profile, service_ms))
                self.requests_served += 1
            else:
                still_running.append(item)

        self.active_work = still_running

        if completed_latencies:
            self.recent_latencies.extend(completed_latencies)
            batch_avg = sum(completed_latencies) / len(completed_latencies)
            sorted_lat = sorted(completed_latencies)
            p95_idx = min(len(sorted_lat) - 1, int(math.floor(0.95 * len(sorted_lat))))
            self.ewma_latency_ms = 0.6 * self.ewma_latency_ms + 0.4 * batch_avg
            self.p95_latency_ms = 0.55 * self.p95_latency_ms + 0.45 * sorted_lat[p95_idx]
            self.ticks_idle = 0
        else:
            self.ticks_idle += 1
            self.ewma_latency_ms = 0.85 * self.ewma_latency_ms + 0.15 * (
                self.base_service_ms + self.network_penalty_ms
            )
            self.p95_latency_ms = max(self.ewma_latency_ms * 1.15, 0.85 * self.p95_latency_ms)

        if self.state not in (NodeState.DRAINING, NodeState.CORDONED):
            if self.cpu_util >= 88.0 or queue_factor >= 0.55:
                self.state = NodeState.OVERLOADED
            else:
                self.state = NodeState.HEALTHY

        util_frac = self.cpu_util / 100.0
        self.power_watts = self.idle_watts + (self.peak_watts - self.idle_watts) * (
            0.7 * util_frac + 0.3 * (util_frac ** 1.4)
        )

        penalty = max(0.0, self.cpu_util - 75.0) * 1.2 + queue_factor * 35.0 + (self.network_penalty_ms * 0.2)
        if self.state in (NodeState.DRAINING, NodeState.CORDONED):
            penalty += 25.0
        self.health_score = max(5.0, min(100.0, 100.0 - penalty))

        return completed_latencies

    def upgrade_tier(self) -> bool:
        order = [NodeTier.MICRO, NodeTier.COMPUTE, NodeTier.MEMORY, NodeTier.HIGH_PERF]
        idx = order.index(self.tier)
        if idx >= len(order) - 1:
            return False
        next_tier = order[idx + 1]
        spec = TIER_SPECS[next_tier]
        self.tier = next_tier
        self.vcpu = spec["vcpu"]
        self.memory_gb = spec["memory_gb"]
        self.max_concurrency = spec["max_concurrency"]
        self.queue_capacity = spec["queue_capacity"]
        self.base_service_ms = spec["base_service_ms"]
        self.hourly_cost = spec["hourly_cost"]
        self.idle_watts = spec["idle_watts"]
        self.peak_watts = spec["peak_watts"]
        return True

    def reset_tick_counters(self) -> None:
        self.recent_routed = 0
        self.recent_dropped = 0

    def to_snapshot(self) -> NodeSnapshot:
        return NodeSnapshot(
            id=self.id,
            name=self.name,
            az=self.az,
            tier=self.tier,
            state=self.state,
            vcpu=self.vcpu,
            memory_gb=self.memory_gb,
            max_concurrency=self.max_concurrency,
            queue_capacity=self.queue_capacity,
            cpu_util=round(self.cpu_util, 1),
            mem_util=round(self.mem_util, 1),
            active_requests=len(self.active_work),
            queued_requests=len(self.queued_work),
            avg_latency_ms=round(self.ewma_latency_ms, 1),
            p95_latency_ms=round(self.p95_latency_ms, 1),
            requests_served=self.requests_served,
            requests_dropped=self.requests_dropped,
            hourly_cost=self.hourly_cost,
            power_watts=round(self.power_watts, 1),
            health_score=round(self.health_score, 1),
            boot_remaining_ticks=self.boot_remaining_ticks,
            recent_routed=self.recent_routed,
            network_penalty_ms=round(self.network_penalty_ms, 1),
        )
