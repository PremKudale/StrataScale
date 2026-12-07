from __future__ import annotations

import math
import random
from typing import List

from .cluster import RequestWorkItem
from .models import TrafficPatternType, WorkloadProfileMode

WORKLOAD_PROFILES = [
    ("web_api", 0.58, 1.8, 1.4, 1, 18.0),
    ("db_query", 0.22, 2.7, 2.6, 1, 30.0),
    ("ml_inference", 0.12, 4.8, 3.8, 2, 52.0),
    ("batch_etl", 0.08, 6.2, 5.4, 3, 75.0),
]

PROFILE_WEIGHT_MODES = {
    WorkloadProfileMode.BALANCED: [0.58, 0.22, 0.12, 0.08],
    WorkloadProfileMode.API_HEAVY: [0.82, 0.12, 0.04, 0.02],
    WorkloadProfileMode.ML_SURGE: [0.24, 0.16, 0.42, 0.18],
    WorkloadProfileMode.DB_HEAVY: [0.22, 0.62, 0.10, 0.06],
}


class TrafficGenerator:
    """Deterministic seeded cloud traffic generator supporting realistic arrival curves."""

    def __init__(self, seed: int = 42) -> None:
        self.rng = random.Random(seed)
        self.injected_burst_rps = 0.0
        self.injected_burst_ticks = 0
        self.seq = 1000

    def trigger_burst(self, extra_rps: float, duration_ticks: int = 12) -> None:
        self.injected_burst_rps = extra_rps
        self.injected_burst_ticks = duration_ticks

    def target_rps(
        self,
        tick: int,
        pattern: TrafficPatternType,
        base_rps: float,
        peak_rps: float,
        manual_override: float | None = None,
    ) -> float:
        if manual_override is not None:
            rps = manual_override
        elif pattern == TrafficPatternType.STEADY:
            noise = self.rng.gauss(0.0, base_rps * 0.04)
            rps = max(5.0, base_rps + noise)
        elif pattern == TrafficPatternType.DIURNAL_WAVE:
            phase = (tick % 120) / 120.0 * 2.0 * math.pi
            wave = 0.5 * (1.0 - math.cos(phase))
            ripple = 0.08 * math.sin(phase * 3.0)
            factor = max(0.0, min(1.1, wave + ripple))
            rps = base_rps + (peak_rps - base_rps) * factor + self.rng.gauss(0.0, base_rps * 0.05)
        elif pattern == TrafficPatternType.FLASH_CROWD:
            t = tick % 120
            if t < 20:
                rps = base_rps
            elif t < 32:
                ramp = (t - 20) / 12.0
                rps = base_rps + (peak_rps - base_rps) * (ramp ** 1.6)
            elif t < 50:
                rps = peak_rps + self.rng.gauss(0.0, peak_rps * 0.04)
            else:
                decay = math.exp(-0.075 * (t - 50))
                rps = base_rps + (peak_rps - base_rps) * decay
            rps += self.rng.gauss(0.0, max(2.0, rps * 0.03))
        elif pattern == TrafficPatternType.BURSTY_PARETO:
            rps = base_rps * (0.9 + 0.25 * math.sin(tick * 0.17))
            if self.rng.random() < 0.22:
                burst = min(1.0, (self.rng.paretovariate(1.7) - 1.0) * 0.45)
                rps += (peak_rps - base_rps) * burst
            rps += self.rng.gauss(0.0, base_rps * 0.06)
        elif pattern == TrafficPatternType.STEP_RAMP:
            step_idx = (tick // 20) % 6
            levels = [0.0, 0.25, 0.55, 0.85, 1.0, 0.35]
            rps = base_rps + (peak_rps - base_rps) * levels[step_idx]
            rps += self.rng.gauss(0.0, max(2.0, rps * 0.03))
        else:
            rps = base_rps

        if self.injected_burst_ticks > 0:
            rps += self.injected_burst_rps
            self.injected_burst_ticks -= 1
            if self.injected_burst_ticks == 0:
                self.injected_burst_rps = 0.0

        return max(1.0, rps)

    def generate_requests(
        self,
        tick: int,
        rps: float,
        tick_sec: float,
        profile_mode: WorkloadProfileMode = WorkloadProfileMode.BALANCED,
    ) -> List[RequestWorkItem]:
        expected_count = rps * tick_sec
        count = int(expected_count)
        if self.rng.random() < (expected_count - count):
            count += 1

        items: List[RequestWorkItem] = []
        weights = PROFILE_WEIGHT_MODES.get(profile_mode, [p[1] for p in WORKLOAD_PROFILES])
        chosen = self.rng.choices(WORKLOAD_PROFILES, weights=weights, k=count)
        for name, _, cpu_cost, mem_cost, base_ticks, base_lat in chosen:
            jitter = self.rng.uniform(0.85, 1.2)
            self.seq += 1
            items.append(
                RequestWorkItem(
                    cpu_cost=cpu_cost * jitter,
                    mem_cost=mem_cost * jitter,
                    remaining_ticks=base_ticks,
                    arrival_tick=tick,
                    base_latency_ms=base_lat * jitter,
                    profile=name,
                    req_id=f"REQ-{self.seq}",
                )
            )
        return items
