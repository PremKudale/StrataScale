from __future__ import annotations

from enum import Enum
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class LoadBalancerType(str, Enum):
    ROUND_ROBIN = "round_robin"
    WEIGHTED_ROUND_ROBIN = "weighted_round_robin"
    LEAST_CONNECTIONS = "least_connections"
    LEAST_RESPONSE_TIME = "least_response_time"
    POWER_OF_TWO = "power_of_two_choices"
    ADAPTIVE_SCORE = "adaptive_ai_score"


class AutoScalerType(str, Enum):
    STATIC = "none"
    REACTIVE_THRESHOLD = "reactive_threshold"
    PREDICTIVE_FORECAST = "predictive_forecast"
    QUEUE_SLO = "queue_slo"
    HYBRID_COST_AWARE = "hybrid_cost_aware"


class TrafficPatternType(str, Enum):
    STEADY = "steady"
    DIURNAL_WAVE = "diurnal_wave"
    FLASH_CROWD = "flash_crowd"
    BURSTY_PARETO = "bursty_pareto"
    STEP_RAMP = "step_ramp"


class NodeTier(str, Enum):
    MICRO = "micro-t3"
    COMPUTE = "compute-c6i"
    MEMORY = "memory-r6i"
    HIGH_PERF = "turbo-c7g"


class NodeState(str, Enum):
    PROVISIONING = "provisioning"
    HEALTHY = "healthy"
    OVERLOADED = "overloaded"
    DRAINING = "draining"
    CORDONED = "cordoned"
    FAILED = "failed"


class WorkloadProfileMode(str, Enum):
    BALANCED = "balanced"
    API_HEAVY = "api_heavy"
    ML_SURGE = "ml_surge"
    DB_HEAVY = "db_heavy"


class SimulationConfig(BaseModel):
    seed: int = Field(default=42, ge=0, le=999999)
    tick_interval_ms: int = Field(default=500, ge=100, le=2000)
    initial_nodes: int = Field(default=4, ge=1, le=24)
    min_nodes: int = Field(default=2, ge=1, le=20)
    max_nodes: int = Field(default=18, ge=2, le=40)
    default_tier: NodeTier = NodeTier.COMPUTE
    load_balancer: LoadBalancerType = LoadBalancerType.ADAPTIVE_SCORE
    auto_scaler: AutoScalerType = AutoScalerType.HYBRID_COST_AWARE
    traffic_pattern: TrafficPatternType = TrafficPatternType.DIURNAL_WAVE
    workload_profile: WorkloadProfileMode = WorkloadProfileMode.BALANCED
    base_rps: float = Field(default=60.0, ge=5.0, le=1000.0)
    peak_rps: float = Field(default=280.0, ge=10.0, le=2500.0)
    sla_latency_ms: float = Field(default=180.0, ge=20.0, le=2000.0)
    scale_up_cpu_threshold: float = Field(default=72.0, ge=30.0, le=95.0)
    scale_down_cpu_threshold: float = Field(default=28.0, ge=5.0, le=60.0)
    cooldown_ticks: int = Field(default=8, ge=1, le=60)
    cold_start_ticks: int = Field(default=5, ge=1, le=30)
    manual_rps_override: Optional[float] = Field(default=None, ge=0.0, le=3000.0)


class NodeSnapshot(BaseModel):
    id: str
    name: str
    az: str
    tier: NodeTier
    state: NodeState
    vcpu: int
    memory_gb: int
    max_concurrency: int
    queue_capacity: int
    cpu_util: float
    mem_util: float
    active_requests: int
    queued_requests: int
    avg_latency_ms: float
    p95_latency_ms: float
    requests_served: int
    requests_dropped: int
    hourly_cost: float
    power_watts: float
    health_score: float
    boot_remaining_ticks: int
    recent_routed: int
    network_penalty_ms: float


class TrafficFlowArc(BaseModel):
    node_id: str
    requests_routed: int
    avg_latency_ms: float
    dropped: int


class ScaleEvent(BaseModel):
    tick: int
    timestamp_sim: str
    action: Literal["scale_out", "scale_in", "chaos_kill", "az_outage", "az_recover", "spike_injected", "self_heal"]
    delta: int
    reason: str
    nodes_after: int


class TickMetrics(BaseModel):
    tick: int
    sim_time_sec: float
    incoming_rps: float
    predicted_rps: float
    processed_rps: float
    dropped_rps: float
    avg_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    avg_cpu_util: float
    avg_mem_util: float
    active_nodes: int
    provisioning_nodes: int
    draining_nodes: int
    failed_nodes: int
    total_queue_depth: int
    sla_compliance_pct: float
    hourly_cost_rate: float
    cumulative_cost_usd: float
    power_kw: float
    cumulative_kwh: float


class ClusterSummary(BaseModel):
    total_requests: int
    total_completed: int
    total_dropped: int
    total_sla_violations: int
    overall_sla_pct: float
    cumulative_cost_usd: float
    cost_per_1k_requests: float
    cumulative_kwh: float
    scale_out_count: int
    scale_in_count: int
    oscillation_index: float


class RequestTraceEntry(BaseModel):
    req_id: str
    tick: int
    profile: str
    node_name: str
    az: str
    latency_ms: float
    status: Literal["200 OK", "SLA BREACH", "503 SHED"]


class SimulationSnapshot(BaseModel):
    running: bool
    paused: bool
    config: SimulationConfig
    current_metrics: TickMetrics
    summary: ClusterSummary
    nodes: List[NodeSnapshot]
    flow_arcs: List[TrafficFlowArc]
    recent_events: List[ScaleEvent]
    recent_traces: List[RequestTraceEntry] = Field(default_factory=list)
    history: List[TickMetrics]
    degraded_azs: List[str]


class ChaosAction(BaseModel):
    action: Literal["kill_node", "az_outage", "recover_az", "inject_spike", "heal_all"]
    target: Optional[str] = None
    magnitude: float = Field(default=2.5, ge=1.0, le=10.0)


class ManualNodeRequest(BaseModel):
    tier: NodeTier = NodeTier.COMPUTE
    az: Optional[str] = None
    boot_ticks: Optional[int] = Field(default=None, ge=0, le=20)


class DrainNodeRequest(BaseModel):
    node_id: str


class NodeActionRequest(BaseModel):
    node_id: str
    action: Literal["drain", "cordon", "uncordon", "upgrade", "stress", "revive"]


class ClusterOpRequest(BaseModel):
    action: Literal["force_scale_out", "force_scale_in", "rebalance_az", "flush_queues", "send_burst"]
    count: int = Field(default=2, ge=1, le=6)


class BenchmarkScenario(BaseModel):
    name: str
    load_balancer: LoadBalancerType
    auto_scaler: AutoScalerType


class BenchmarkRequest(BaseModel):
    seed: int = Field(default=42, ge=0, le=999999)
    ticks: int = Field(default=120, ge=30, le=400)
    traffic_pattern: TrafficPatternType = TrafficPatternType.FLASH_CROWD
    base_rps: float = Field(default=60.0, ge=10.0, le=500.0)
    peak_rps: float = Field(default=320.0, ge=20.0, le=1500.0)
    sla_latency_ms: float = Field(default=180.0, ge=30.0, le=1000.0)
    initial_nodes: int = Field(default=4, ge=1, le=16)
    min_nodes: int = Field(default=2, ge=1, le=16)
    max_nodes: int = Field(default=16, ge=2, le=32)
    scenarios: Optional[List[BenchmarkScenario]] = None


class BenchmarkResultItem(BaseModel):
    name: str
    load_balancer: LoadBalancerType
    auto_scaler: AutoScalerType
    sla_compliance_pct: float
    avg_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    drop_rate_pct: float
    total_cost_usd: float
    cost_per_1k_requests: float
    total_kwh: float
    scale_events: int
    oscillation_index: float
    latency_series: List[float]
    rps_series: List[float]
    node_count_series: List[int]
    cpu_series: List[float]


class BenchmarkResponse(BaseModel):
    seed: int
    ticks: int
    traffic_pattern: TrafficPatternType
    results: List[BenchmarkResultItem]
