from __future__ import annotations

from dataclasses import dataclass
import math
from typing import List

from .cluster import CloudNode
from .models import AutoScalerType, NodeState, SimulationConfig


@dataclass
class ScalingDecision:
    delta: int
    reason: str
    predicted_rps: float


class HoltForecaster:
    """Holt's Double Exponential Smoothing for online short-horizon RPS prediction."""

    def __init__(self, alpha: float = 0.45, beta: float = 0.28) -> None:
        self.alpha = alpha
        self.beta = beta
        self.level: float | None = None
        self.trend: float = 0.0

    def reset(self) -> None:
        self.level = None
        self.trend = 0.0

    def update_and_forecast(self, observed_rps: float, horizon_ticks: int = 6) -> float:
        if self.level is None:
            self.level = observed_rps
            self.trend = 0.0
            return observed_rps

        prev_level = self.level
        self.level = self.alpha * observed_rps + (1.0 - self.alpha) * (prev_level + self.trend)
        self.trend = self.beta * (self.level - prev_level) + (1.0 - self.beta) * self.trend
        damped_trend = self.trend * sum(0.85 ** i for i in range(1, horizon_ticks + 1))
        return max(1.0, self.level + damped_trend)


class AutoScaler:
    """Multi-policy cloud auto-scaler with cooldown, hysteresis, and predictive forecasting."""

    def __init__(self) -> None:
        self.forecaster = HoltForecaster()
        self.last_scale_tick: int = -999
        self.low_util_streak: int = 0
        self.high_util_streak: int = 0

    def reset(self) -> None:
        self.forecaster.reset()
        self.last_scale_tick = -999
        self.low_util_streak = 0
        self.high_util_streak = 0

    def evaluate(
        self,
        tick: int,
        observed_rps: float,
        p95_latency_ms: float,
        nodes: List[CloudNode],
        config: SimulationConfig,
    ) -> ScalingDecision:
        predicted_rps = self.forecaster.update_and_forecast(
            observed_rps, horizon_ticks=max(3, config.cold_start_ticks + 2)
        )

        policy = config.auto_scaler
        if policy == AutoScalerType.STATIC:
            return ScalingDecision(delta=0, reason="Static cluster policy", predicted_rps=predicted_rps)

        active_or_booting = [
            n for n in nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED, NodeState.PROVISIONING)
        ]
        healthy = [n for n in nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED)]
        current_count = len(active_or_booting)

        avg_cpu = (sum(n.cpu_util for n in healthy) / len(healthy)) if healthy else 0.0
        total_queued = sum(len(n.queued_work) for n in healthy)
        avg_queue_per_node = (total_queued / len(healthy)) if healthy else 0.0
        avg_node_rps_cap = (
            sum((n.max_concurrency / max(0.35, n.base_service_ms / 22.0)) for n in healthy) / len(healthy)
            if healthy
            else 38.0
        )

        in_cooldown = (tick - self.last_scale_tick) < config.cooldown_ticks

        if avg_cpu >= config.scale_up_cpu_threshold:
            self.high_util_streak += 1
            self.low_util_streak = 0
        elif avg_cpu <= config.scale_down_cpu_threshold and total_queued == 0:
            self.low_util_streak += 1
            self.high_util_streak = 0
        else:
            self.high_util_streak = 0
            self.low_util_streak = 0

        delta = 0
        reason = "Within target envelope"

        if policy == AutoScalerType.REACTIVE_THRESHOLD:
            if not in_cooldown and (avg_cpu >= config.scale_up_cpu_threshold or avg_queue_per_node >= 8.0):
                step = 2 if avg_cpu >= 88.0 or avg_queue_per_node >= 18.0 else 1
                delta = min(step, config.max_nodes - current_count)
                reason = f"Reactive CPU {avg_cpu:.1f}% >= {config.scale_up_cpu_threshold:.0f}% (q={total_queued})"
            elif not in_cooldown and self.low_util_streak >= 4 and current_count > config.min_nodes:
                delta = -1
                reason = f"Reactive scale-in: sustained low CPU {avg_cpu:.1f}%"

        elif policy == AutoScalerType.PREDICTIVE_FORECAST:
            safe_rps_per_node = avg_node_rps_cap * 0.68
            desired_nodes = max(
                config.min_nodes,
                min(config.max_nodes, math.ceil(predicted_rps / max(8.0, safe_rps_per_node))),
            )
            if desired_nodes > current_count and not in_cooldown:
                delta = min(3, desired_nodes - current_count)
                reason = f"Forecast {predicted_rps:.0f} RPS -> pre-warm +{delta} nodes"
            elif desired_nodes < current_count and not in_cooldown and self.low_util_streak >= 3:
                delta = -1
                reason = f"Forecast {predicted_rps:.0f} RPS allows consolidation (-1)"

        elif policy == AutoScalerType.QUEUE_SLO:
            latency_ratio = p95_latency_ms / max(20.0, config.sla_latency_ms)
            if not in_cooldown and (latency_ratio >= 0.85 or avg_queue_per_node >= 5.0):
                step = 2 if latency_ratio >= 1.25 else 1
                delta = min(step, config.max_nodes - current_count)
                reason = f"SLO guard: p95 {p95_latency_ms:.0f}ms ({latency_ratio:.2f}x SLA)"
            elif (
                not in_cooldown
                and latency_ratio < 0.42
                and total_queued == 0
                and self.low_util_streak >= 4
                and current_count > config.min_nodes
            ):
                delta = -1
                reason = f"SLO headroom ample (p95 {p95_latency_ms:.0f}ms)"

        elif policy == AutoScalerType.HYBRID_COST_AWARE:
            safe_rps_per_node = avg_node_rps_cap * 0.72
            predicted_need = math.ceil(predicted_rps / max(8.0, safe_rps_per_node))
            latency_ratio = p95_latency_ms / max(20.0, config.sla_latency_ms)

            emergency_pressure = avg_cpu >= 84.0 or latency_ratio >= 0.95 or avg_queue_per_node >= 10.0
            predictive_pressure = predicted_need > current_count and self.forecaster.trend > 2.0

            if emergency_pressure and (not in_cooldown or latency_ratio >= 1.25):
                step = min(3, max(1, predicted_need - current_count, 2 if latency_ratio >= 1.15 else 1))
                delta = min(step, config.max_nodes - current_count)
                reason = f"Hybrid emergency scale-out (p95 {p95_latency_ms:.0f}ms, pred {predicted_rps:.0f} RPS)"
            elif predictive_pressure and not in_cooldown:
                delta = min(2, predicted_need - current_count, config.max_nodes - current_count)
                reason = f"Hybrid predictive pre-warm (trend +{self.forecaster.trend:.1f} RPS/t)"
            elif (
                not in_cooldown
                and self.low_util_streak >= 3
                and predicted_need < current_count
                and latency_ratio < 0.55
                and current_count > config.min_nodes
            ):
                delta = -1
                reason = f"Hybrid cost consolidation (CPU {avg_cpu:.1f}%, pred {predicted_rps:.0f} RPS)"

        if delta != 0:
            self.last_scale_tick = tick
            if delta > 0:
                self.low_util_streak = 0
            else:
                self.high_util_streak = 0

        return ScalingDecision(delta=delta, reason=reason, predicted_rps=predicted_rps)


def pick_nodes_to_drain(nodes: List[CloudNode], count: int, min_nodes: int) -> List[CloudNode]:
    candidates = [n for n in nodes if n.state in (NodeState.HEALTHY, NodeState.OVERLOADED)]
    max_removable = max(0, len(candidates) - min_nodes)
    to_remove = min(count, max_removable)
    if to_remove <= 0:
        return []
    candidates.sort(
        key=lambda n: (
            len(n.active_work) + len(n.queued_work),
            -n.hourly_cost,
            n.cpu_util,
        )
    )
    return candidates[:to_remove]
