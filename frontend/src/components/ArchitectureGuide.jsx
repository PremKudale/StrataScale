import React from 'react';
import { BookOpen, Cpu, Network, TrendingUp, Zap, ArrowUpRight } from 'lucide-react';

export default function ArchitectureGuide({ onLaunchLive }) {
  const sections = [
    {
      icon: Network,
      title: '1. Dynamic Load Balancing (Data Plane)',
      bg: 'bg-[#E3EEFF]',
      items: [
        ['Round Robin & Weighted RR', 'Cyclic dispatch across healthy nodes; Weighted RR scales slices by vCPU tier (2-8 cores).'],
        ['Least Connections', 'Normalizes active + queued requests against each VM max concurrency capacity.'],
        ['Least Response Time', 'Tracks per-node EWMA latency plus queue wait penalty to steer away from slow or noisy neighbors.'],
        ['Power of Two Choices (P2C)', 'Samples 2 random routable instances in O(1) time and picks the lighter one - avoids thundering herds.'],
        ['Adaptive AI Multi-Score', 'Minimizes composite cost across load ratio, CPU, EWMA + AZ latency, health score, and a quadratic barrier above 78%.'],
      ],
    },
    {
      icon: TrendingUp,
      title: '2. Elastic Auto-Scaling (Control Plane)',
      bg: 'bg-[#FEF7D6]',
      items: [
        ['Reactive Threshold + Hysteresis', 'Classic target-tracking policy with cooldown window & sustained low-utilization streak to prevent flapping.'],
        ['Predictive Holt Forecasting', 'Double exponential smoothing (level + damped trend) projects RPS ahead of VM cold-start latency.'],
        ['Queue Depth & p95 SLO Guard', 'Applies Little Law (L = lambda * W) by scaling directly on p95 latency vs SLA target and queue buildup.'],
        ['Hybrid Cost-Aware Consolidator', 'Combines trend pre-warming, emergency SLA surge guard, and least-loaded/highest-cost VM draining.'],
      ],
    },
    {
      icon: Cpu,
      title: '3. Queuing Physics & Energy Model',
      bg: 'bg-[#FDE9DF]',
      items: [
        ['Non-Linear M/M/k Saturation', 'Latency scales gently below 70% concurrency, then rises sharply via (rho - 0.70)^1.65 to model context-switch contention.'],
        ['Cold-Start & Graceful Draining', 'Scaled-out VMs enter PROVISIONING state for configurable boot ticks; scaled-in VMs drain in-flight requests cleanly.'],
        ['SPECpower Energy Model', 'Each tier models idle baseline Watts plus dynamic power: P(u) = P_idle + (P_peak - P_idle)(0.7u + 0.3u^1.4).'],
      ],
    },
  ];

  return (
    <div className="space-y-6 py-4">
      <div className="rounded-[32px] bg-[#F4F4F5] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white border border-black/5 flex items-center justify-center text-[#181512]">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF5400] font-semibold">
              System Architecture & Math
            </span>
            <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.025em] text-[#181512]">
              StrataScale Queuing & Elasticity Specification
            </h2>
          </div>
        </div>

        {onLaunchLive && (
          <button
            type="button"
            onClick={onLaunchLive}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Open Live Cockpit <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.title} className={`rounded-[28px] ${sec.bg} p-6 space-y-3`}>
              <div className="flex items-center gap-2 border-b border-black/10 pb-3">
                <Icon className="w-4 h-4 text-[#181512]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#181512]">
                  {sec.title}
                </h3>
              </div>
              <div className="space-y-2.5">
                {sec.items.map(([name, desc]) => (
                  <div key={name} className="rounded-2xl bg-white/90 border border-black/5 p-3.5">
                    <div className="text-xs font-semibold text-[#181512] mb-1">{name}</div>
                    <p className="text-[11px] text-[#5C5854] leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-[24px] bg-[#F7EBF1] p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#181512]">
          <Zap className="w-4 h-4 text-[#FF5400]" />
          <span>
            <strong>Demo Workflow:</strong> Start on <em>Viral Flash Crowd</em> with{' '}
            <em>Static + Round Robin</em> to see SLA drop, then hot-swap to{' '}
            <em>Adaptive AI + Hybrid Cost-Aware</em> or run the <em>A/B Benchmark Lab</em>.
          </span>
        </div>
      </div>
    </div>
  );
}
