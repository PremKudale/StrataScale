from __future__ import annotations

import random
from typing import List, Optional

from .cluster import CloudNode
from .models import LoadBalancerType


class LoadBalancer:
    """Stateful dynamic load balancer supporting 6 cloud routing algorithms."""

    def __init__(self, seed: int = 42) -> None:
        self.rng = random.Random(seed + 101)
        self._rr_cursor = 0
        self._wrr_cursor = 0
        self._wrr_remaining = 0

    def reset(self, seed: int = 42) -> None:
        self.rng = random.Random(seed + 101)
        self._rr_cursor = 0
        self._wrr_cursor = 0
        self._wrr_remaining = 0

    def select_node(
        self,
        nodes: List[CloudNode],
        algo: LoadBalancerType,
    ) -> Optional[CloudNode]:
        routable = [n for n in nodes if n.is_routable()]
        if not routable:
            return None

        if algo == LoadBalancerType.ROUND_ROBIN:
            node = routable[self._rr_cursor % len(routable)]
            self._rr_cursor += 1
            return node

        if algo == LoadBalancerType.WEIGHTED_ROUND_ROBIN:
            if self._wrr_remaining <= 0:
                self._wrr_cursor = (self._wrr_cursor + 1) % len(routable)
                node = routable[self._wrr_cursor]
                self._wrr_remaining = max(1, node.vcpu // 2)
            else:
                node = routable[self._wrr_cursor % len(routable)]
            self._wrr_remaining -= 1
            return node

        if algo == LoadBalancerType.LEAST_CONNECTIONS:
            return min(
                routable,
                key=lambda n: (
                    (len(n.active_work) + len(n.queued_work)) / max(1, n.max_concurrency),
                    len(n.queued_work),
                ),
            )

        if algo == LoadBalancerType.LEAST_RESPONSE_TIME:
            return min(
                routable,
                key=lambda n: n.ewma_latency_ms
                + (len(n.queued_work) * 4.5)
                + (len(n.active_work) / max(1, n.max_concurrency)) * 12.0,
            )

        if algo == LoadBalancerType.POWER_OF_TWO:
            if len(routable) == 1:
                return routable[0]
            a, b = self.rng.sample(routable, 2)
            score_a = (len(a.active_work) + len(a.queued_work)) / max(1, a.max_concurrency)
            score_b = (len(b.active_work) + len(b.queued_work)) / max(1, b.max_concurrency)
            return a if score_a <= score_b else b

        def adaptive_cost(n: CloudNode) -> float:
            load_ratio = (len(n.active_work) + 1.4 * len(n.queued_work)) / max(1, n.max_concurrency)
            cpu_term = (n.cpu_util / 100.0) * 1.15
            saturation_barrier = max(0.0, load_ratio - 0.78) ** 2 * 18.0
            latency_term = (n.ewma_latency_ms + n.network_penalty_ms) / 50.0
            health_penalty = (100.0 - n.health_score) / 60.0
            return load_ratio * 2.2 + cpu_term + latency_term + saturation_barrier + health_penalty

        return min(routable, key=adaptive_cost)
