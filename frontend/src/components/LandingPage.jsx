import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

function GeometricIcon({ variant }) {
  if (variant === 'grid') {
    return (
      <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#181512]" fill="none">
        {[4, 14, 24].map((x) =>
          [4, 14, 24].map((y) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" fill="currentColor" />
          ))
        )}
        <path d="M6 6H26M6 16H26M6 26H16M6 6V26M16 6V26M26 6V16" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    );
  }
  if (variant === 'star') {
    return (
      <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#181512]" fill="none">
        <path d="M18 4V32M4 18H32M8 8L28 28M28 8L8 28" stroke="currentColor" strokeWidth="1.2" />
        {[
          [18, 4], [18, 32], [4, 18], [32, 18], [8, 8], [28, 28], [28, 8], [8, 28], [18, 18],
        ].map(([x, y], i) => (
          <rect key={i} x={x - 2} y={y - 2} width="4" height="4" fill="currentColor" />
        ))}
      </svg>
    );
  }
  if (variant === 'snake') {
    return (
      <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#181512]" fill="none">
        <path d="M6 8H28V18H6V28H28" stroke="currentColor" strokeWidth="1.2" />
        {[
          [6, 8], [17, 8], [28, 8], [28, 18], [17, 18], [6, 18], [6, 28], [17, 28], [28, 28],
        ].map(([x, y], i) => (
          <rect key={i} x={x - 2} y={y - 2} width="4" height="4" fill="currentColor" />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#181512]" fill="none">
      <path d="M18 4L30 16L18 28L6 16Z" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 10L24 22M24 10L12 22" stroke="currentColor" strokeWidth="1.2" />
      {[
        [18, 4], [30, 16], [18, 28], [6, 16], [18, 16], [12, 10], [24, 10], [12, 22], [24, 22],
      ].map(([x, y], i) => (
        <rect key={i} x={x - 1.8} y={y - 1.8} width="3.6" height="3.6" fill="currentColor" />
      ))}
    </svg>
  );
}

function CrestMark() {
  return (
    <svg viewBox="0 0 28 28" className="w-6 h-6 text-[#181512]" fill="currentColor">
      <rect x="12" y="3" width="4" height="4" />
      <rect x="5" y="7" width="4" height="4" />
      <rect x="19" y="7" width="4" height="4" />
      <path d="M6 12H22L19 20H9L6 12Z" />
      <rect x="11" y="21" width="6" height="3.5" rx="1" />
    </svg>
  );
}

const HERO_HOTSPOTS = [
  {
    id: 'mesh',
    label: 'Adaptive AI Mesh',
    desc: 'Multi-objective traffic routing across 3 Availability Zones with real-time saturation avoidance.',
    cta: 'Open Cockpit',
    tab: 'live',
    dotPos: 'left-[22%] bottom-[26%]',
  },
  {
    id: 'scaler',
    label: 'Holt Predictive Scaler',
    desc: 'Double exponential smoothing pre-warms cloud instances ahead of incoming traffic surges.',
    cta: 'Test Auto-Scaler',
    tab: 'live',
    dotPos: 'left-[54%] top-[44%]',
  },
  {
    id: 'bench',
    label: 'A/B Benchmark Suite',
    desc: 'Replay deterministic workload traces across 5 competing architectures and export CSV telemetry.',
    cta: 'Run Benchmark',
    tab: 'benchmark',
    dotPos: 'right-[18%] bottom-[34%]',
  },
];

const SHOWCASE_SCENARIOS = [
  {
    id: 'flash',
    titleLine1: 'FLASH CROWD',
    titleLine2: 'SURGE',
    subtitle: 'Predictive / Holt-Winters / Zero-Drop SLA',
    bg: 'bg-[#E3EEFF]',
    badgeBg: 'bg-[#D3E3FD]',
    image: '/images/showcase-server-racks.jpg',
    imageAlt: 'Modular cloud server blade racks',
    badgePrimary: 'ADAPTIVE AI',
    badgeSecondary: 'SLA Certified <= 180ms',
    cardTitle: 'HOLT PREDICTIVE + ADAPTIVE',
    cardSub: '60 -> 320 RPS Viral Spike / 3-AZ Mesh / Pre-Warm Boot Guard',
    orangeLabel: 'Burst Capacity',
    orangeValue: '60 - 320 RPS',
    grayLabel: 'Cold-Start Guard',
    grayValue: '5-Tick Pre-Warm',
    footerLabel: 'Cluster Policy',
    footerValue: 'Hybrid Cost-Aware · 2-18 Nodes',
    preset: {
      traffic_pattern: 'flash_crowd',
      load_balancer: 'adaptive_ai_score',
      auto_scaler: 'hybrid_cost_aware',
      base_rps: 60,
      peak_rps: 320,
    },
  },
  {
    id: 'bursty',
    titleLine1: 'BURSTY PARETO',
    titleLine2: 'CHAOS',
    subtitle: 'Power-of-Two / Queue SLO / Fault Resilience',
    bg: 'bg-[#FDE9DF]',
    badgeBg: 'bg-[#FAD5C4]',
    image: '/images/hero-cloud-datacenter.jpg',
    imageAlt: 'Modern hyperscale cloud data center',
    badgePrimary: 'P2C + SLO',
    badgeSecondary: 'Heavy-Tail Stress Test',
    cardTitle: 'QUEUE SLO + POWER OF TWO',
    cardSub: 'Stochastic Micro-Bursts / Little Law Scaling / Auto-Heal',
    orangeLabel: 'Peak Burst Surge',
    orangeValue: '50 - 420 RPS',
    grayLabel: 'Routing Complexity',
    grayValue: 'O(1) Two-Choice',
    footerLabel: 'Cluster Policy',
    footerValue: 'Queue SLO Guard · 3-20 Nodes',
    preset: {
      traffic_pattern: 'bursty_pareto',
      load_balancer: 'power_of_two_choices',
      auto_scaler: 'queue_slo',
      base_rps: 50,
      peak_rps: 420,
    },
  },
  {
    id: 'diurnal',
    titleLine1: 'DIURNAL',
    titleLine2: 'EFFICIENCY',
    subtitle: 'Cost-Aware / SPECpower / Graceful Drain',
    bg: 'bg-[#FEF7D6]',
    badgeBg: 'bg-[#FAECAF]',
    image: '/images/iso-stage-scale.jpg',
    imageAlt: 'Elastic containerized compute pods',
    badgePrimary: 'GREEN CLOUD',
    badgeSecondary: 'Lowest $/1k Requests',
    cardTitle: 'BIN-PACKING CONSOLIDATION',
    cardSub: '24h Sinusoidal Wave / Idle Drain / Power-Proportional VMs',
    orangeLabel: 'Energy Model',
    orangeValue: 'SPECpower kWh',
    grayLabel: 'Scale-In Mode',
    grayValue: 'Graceful Drain',
    footerLabel: 'Cluster Policy',
    footerValue: 'Hybrid Cost-Aware · 2-14 Nodes',
    preset: {
      traffic_pattern: 'diurnal_wave',
      load_balancer: 'least_response_time',
      auto_scaler: 'hybrid_cost_aware',
      base_rps: 45,
      peak_rps: 240,
    },
  },
];

const ACCORDION_STAGES = [
  {
    id: 'ingest',
    title: 'Workload ingestion & traffic curves',
    desc: 'We synthesize realistic diurnal, viral flash-crowd, Pareto micro-burst, and staircase traffic traces across heterogeneous request profiles (API, DB, ML, ETL).',
    metric: '5 Arrival Models · Seeded Trace',
    actionLabel: 'Inspect Traffic Generator',
    targetTab: 'live',
    visual: 'campus',
  },
  {
    id: 'balance',
    title: 'Dynamic multi-AZ load balancing',
    desc: 'Every request is dispatched across us-east-1a/b/c using Adaptive AI Scoring, Power-of-Two Choices, Least Response Time, or Weighted Round Robin.',
    metric: '6 Routing Algorithms · Hot-Swappable',
    actionLabel: 'Open Live Mesh',
    targetTab: 'live',
    visual: 'mesh',
  },
  {
    id: 'scale',
    title: 'Predictive elasticity & cold-start guard',
    desc: 'Holt Double Exponential Smoothing forecasts traffic surges ahead of VM provisioning delays, gracefully draining idle nodes to minimize cost and kWh.',
    metric: '5 Auto-Scalers · M/M/k Physics',
    actionLabel: 'Run A/B Benchmark',
    targetTab: 'benchmark',
    visual: 'pods',
  },
];

export default function LandingPage({ onNavigate, onLaunchPreset }) {
  const [openStage, setOpenStage] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState(0);
  const [scenarioIdx, setScenarioIdx] = useState(0);

  const hotspot = HERO_HOTSPOTS[activeHotspot];
  const scenario = SHOWCASE_SCENARIOS[scenarioIdx];

  return (
    <div className="space-y-24 pb-20">
      <section className="pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-8">
          <div className="lg:col-span-7">
            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-medium tracking-[-0.03em] leading-[1.03] text-[#181512] uppercase">
              WE ORCHESTRATE TOMORROW&apos;S
              <br />
              CLOUD ELASTICITY TODAY
            </h1>
          </div>
          <div className="lg:col-span-5 lg:pb-1">
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#5C5854] max-w-md lg:ml-auto">
              StrataScale simulates multi-AZ load balancing and predictive auto-scaling with
              mathematical precision. Benchmark algorithms, inject chaos faults, and protect every
              latency SLA.
            </p>
          </div>
        </div>

        <div className="relative rounded-[32px] overflow-hidden bg-[#5B9FD1] h-[440px] sm:h-[530px] shadow-[0_24px_70px_-20px_rgba(24,21,18,0.16)]">
          <img
            src="/images/hero-cloud-datacenter.jpg"
            alt="Modern hyperscale cloud data center"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181512]/35 via-transparent to-transparent pointer-events-none" />

          <div className="hidden sm:block absolute top-0 left-[32%] -translate-x-1/2 w-12 h-11 bg-white rounded-b-full" />
          <div className="hidden sm:block absolute bottom-10 left-0 w-10 h-10 bg-white rounded-r-full" />
          <div className="hidden sm:block absolute bottom-10 right-0 w-10 h-10 bg-white rounded-l-full" />

          {HERO_HOTSPOTS.map((hs, idx) => {
            const isActive = idx === activeHotspot;
            return (
              <button
                key={hs.id}
                type="button"
                onClick={() => setActiveHotspot(idx)}
                title={hs.label}
                className={`hidden sm:flex absolute ${hs.dotPos} z-10 items-center gap-2 cursor-pointer group`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-[#FF5400] scale-110 shadow-lg'
                      : 'bg-white/40 backdrop-blur-md hover:bg-white/70'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md transition-all ${
                    isActive
                      ? 'bg-[#181512] text-white'
                      : 'bg-white/75 text-[#181512] opacity-85 group-hover:opacity-100'
                  }`}
                >
                  {hs.label}
                </span>
              </button>
            );
          })}

          <div className="absolute left-6 sm:left-16 bottom-8 sm:bottom-14 z-20">
            <div className="relative backdrop-blur-xl bg-[#181512]/45 border border-white/40 rounded-2xl p-5 w-72 sm:w-80 shadow-2xl text-white">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF5400] bg-white px-2 py-0.5 rounded-full font-semibold">
                  0{activeHotspot + 1} / 03
                </span>
                <div className="flex gap-1">
                  {HERO_HOTSPOTS.map((h, i) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setActiveHotspot(i)}
                      className={`w-2 h-2 rounded-full cursor-pointer transition-all ${
                        i === activeHotspot ? 'bg-[#FF5400] w-5' : 'bg-white/50 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="text-base font-semibold tracking-tight mb-1">{hotspot.label}</div>
              <p className="text-xs text-white/90 leading-relaxed mb-4">{hotspot.desc}</p>

              <button
                type="button"
                onClick={() => onNavigate(hotspot.tab)}
                className="w-full flex items-center justify-between bg-white hover:bg-[#FEF7D6] text-[#181512] rounded-full pl-4 pr-1.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-sm"
              >
                <span>{hotspot.cta}</span>
                <span className="w-6 h-6 rounded-full bg-[#181512] text-white flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 lg:pr-6">
          <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.025em] leading-[1.12] text-[#181512] mb-4">
            Reimagining cloud elasticity with purpose
          </h2>
          <p className="text-sm text-[#5C5854] leading-relaxed mb-6">
            StrataScale models cloud workloads with purpose—combining M/M/k queueing physics,
            multi-objective traffic routing, and predictive auto-scaling to protect SLAs while
            cutting cloud cost and energy draw.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Explore Live Simulator</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() =>
                onLaunchPreset({
                  load_balancer: 'adaptive_ai_score',
                  auto_scaler: 'hybrid_cost_aware',
                  traffic_pattern: 'diurnal_wave',
                })
              }
              className="text-left rounded-[28px] bg-[#FEF7D6] hover:shadow-lg transition-all p-7 min-h-[220px] flex flex-col justify-between cursor-pointer group"
            >
              <CrestMark />
              <div>
                <div className="text-xl font-normal text-[#181512] mb-1.5 flex items-center justify-between">
                  <span>Scaling smart</span>
                  <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-xs text-[#5C5854] leading-relaxed">
                  Energy-efficient, cost-aware bin packing and predictive pre-warming for zero cold
                  starts.
                </p>
              </div>
            </button>

            <div className="hidden sm:flex rounded-[28px] bg-[#F4F4F5] min-h-[220px] items-end justify-end overflow-hidden p-4">
              <svg viewBox="0 0 200 200" className="w-full h-full text-white">
                <path d="M0 0 H185 C135 55, 85 120, 0 185 Z" fill="currentColor" />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="hidden sm:grid grid-cols-2 gap-2.5 p-2 bg-white">
              <div className="rounded-2xl bg-[#F4F4F5]" />
              <div className="rounded-2xl rounded-tr-[44px] bg-[#F4F4F5]" />
              <div className="rounded-2xl bg-[#F4F4F5]" />
              <div className="rounded-2xl bg-[#F4F4F5]" />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="text-left rounded-[28px] bg-[#E3EEFF] hover:shadow-lg transition-all p-6 min-h-[220px] flex flex-col justify-between cursor-pointer group"
            >
              <CrestMark />
              <div>
                <div className="text-xl font-normal text-[#181512] mb-1.5 flex items-center justify-between">
                  <span>Routing together</span>
                  <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-xs text-[#5C5854] leading-relaxed">
                  Multi-AZ mesh built for sub-second load balancing and chaos failover resilience.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('benchmark')}
              className="text-left rounded-[28px] bg-[#FDE9DF] hover:shadow-lg transition-all p-6 min-h-[220px] flex flex-col justify-between cursor-pointer group"
            >
              <CrestMark />
              <div>
                <div className="text-xl font-normal text-[#181512] mb-1.5 flex items-center justify-between">
                  <span>A/B benchmarks</span>
                  <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-xs text-[#5C5854] leading-relaxed">
                  Side-by-side deterministic trace evaluation across 5 cloud strategies.
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF5400] font-semibold">
              Interactive Simulation Presets
            </span>
            <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-[#181512] mt-1">
              Featured Workload Scenarios
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SHOWCASE_SCENARIOS.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  idx === scenarioIdx
                    ? 'bg-[#181512] text-white'
                    : 'bg-[#F4F4F5] text-[#5C5854] hover:text-[#181512]'
                }`}
              >
                {sc.titleLine1}
              </button>
            ))}
          </div>
        </div>

        <div className={`rounded-[32px] ${scenario.bg} p-6 sm:p-10 overflow-hidden transition-colors duration-300`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h3 className="text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98] text-[#181512] uppercase">
                  {scenario.titleLine1}
                  <br />
                  {scenario.titleLine2}
                </h3>
                <p className="text-xs text-[#5C5854] mt-2 font-medium">{scenario.subtitle}</p>
              </div>

              <div className="rounded-2xl overflow-hidden h-56 sm:h-64 bg-white/60 border border-white shadow-sm">
                <img
                  src={scenario.image}
                  alt={scenario.imageAlt}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="flex flex-wrap gap-2">
                <span className="px-3.5 py-1.5 rounded-full bg-white text-[11px] font-semibold uppercase tracking-wide text-[#181512]">
                  {scenario.badgePrimary}
                </span>
                <span className={`px-3.5 py-1.5 rounded-full ${scenario.badgeBg} text-[11px] font-medium text-[#181512]`}>
                  {scenario.badgeSecondary}
                </span>
              </div>

              <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm space-y-4">
                <div>
                  <div className="text-lg font-semibold text-[#181512] uppercase tracking-tight">
                    {scenario.cardTitle}
                  </div>
                  <p className="text-xs text-[#5C5854] mt-0.5">{scenario.cardSub}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#FF5400] text-white p-4">
                    <div className="text-[11px] text-white/85 font-medium">{scenario.orangeLabel}</div>
                    <div className="text-base sm:text-lg font-semibold font-mono mt-1">
                      {scenario.orangeValue}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#F4F4F5] text-[#181512] p-4">
                    <div className="text-[11px] text-[#5C5854] font-medium">{scenario.grayLabel}</div>
                    <div className="text-base sm:text-lg font-semibold mt-1">{scenario.grayValue}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4F4F5] px-4 py-3">
                  <div>
                    <div className="text-[11px] text-[#5C5854]">{scenario.footerLabel}</div>
                    <div className="text-xs font-semibold text-[#181512]">{scenario.footerValue}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchPreset(scenario.preset)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Launch Scenario <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-10">
        <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-center text-[#181512]">
          Where precision meets
          <br />
          cloud opportunity
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              bg: 'bg-[#FEF7D6]',
              icon: 'grid',
              title: 'Energy efficiency',
              desc: 'SPECpower dynamic wattage modeling and idle VM draining cut unnecessary cluster kWh.',
              action: () => onNavigate('live'),
            },
            {
              bg: 'bg-[#E3EEFF]',
              icon: 'star',
              title: 'Smart routing',
              desc: 'Six algorithms from Round Robin to Adaptive AI Multi-Score eliminate hot-spot saturation.',
              action: () => onNavigate('live'),
            },
            {
              bg: 'bg-[#FDE9DF]',
              icon: 'snake',
              title: 'Chaos resilience',
              desc: 'Inject live instance crashes, AZ latency degradation, and traffic surges with auto-healing.',
              action: () => onNavigate('live'),
            },
            {
              bg: 'bg-[#F7EBF1]',
              icon: 'diamond',
              title: 'Rigorous benchmarks',
              desc: 'Replay deterministic traces across competing strategies and export CSV/JSON telemetry.',
              action: () => onNavigate('benchmark'),
            },
          ].map((card) => (
            <button
              type="button"
              key={card.title}
              onClick={card.action}
              className={`text-left rounded-[28px] ${card.bg} p-7 min-h-[260px] flex flex-col justify-between hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer`}
            >
              <GeometricIcon variant={card.icon} />
              <div>
                <h3 className="text-xl font-normal text-[#181512] mb-2">{card.title}</h3>
                <p className="text-xs text-[#5C5854] leading-relaxed">{card.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-8">
        <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-center text-[#181512]">
          The journey of
          <br />
          cloud elasticity
        </h2>

        <div className="flex flex-col lg:flex-row gap-3 min-h-[430px]">
          {ACCORDION_STAGES.map((stage, idx) => {
            const isOpen = openStage === idx;
            if (isOpen) {
              return (
                <div
                  key={stage.id}
                  className="flex-1 rounded-[28px] bg-[#F4F4F5] p-6 sm:p-10 flex flex-col justify-between transition-all"
                >
                  <div className="max-w-lg mx-auto text-center space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF5400] font-semibold">
                      Stage 0{idx + 1} · {stage.metric}
                    </span>
                    <h3 className="text-2xl font-normal text-[#181512]">{stage.title}</h3>
                    <p className="text-xs sm:text-sm text-[#5C5854] leading-relaxed">{stage.desc}</p>
                  </div>

                  <div className="my-5 flex justify-center">
                    {stage.visual === 'campus' && (
                      <img
                        src="/images/iso-cluster-site.jpg"
                        alt="Isometric cloud infrastructure campus"
                        className="h-48 sm:h-56 w-auto object-contain rounded-2xl mix-blend-multiply"
                      />
                    )}
                    {stage.visual === 'pods' && (
                      <img
                        src="/images/iso-stage-scale.jpg"
                        alt="Elastic containerized compute pods scaling"
                        className="h-48 sm:h-56 w-auto object-contain rounded-2xl mix-blend-multiply"
                      />
                    )}
                    {stage.visual === 'mesh' && (
                      <svg viewBox="0 0 460 190" className="w-full max-w-md h-48">
                        <rect x="175" y="12" width="110" height="36" rx="18" fill="#181512" />
                        <text x="230" y="34" textAnchor="middle" fill="#FFFFFF" className="text-[11px] font-mono font-semibold">
                          ADAPTIVE LB
                        </text>
                        {[80, 230, 380].map((tx, i) => (
                          <g key={tx}>
                            <path
                              d={`M 230 48 C 230 85, ${tx} 85, ${tx} 122`}
                              fill="none"
                              stroke={i === 1 ? '#FF5400' : '#2563EB'}
                              strokeWidth="2.4"
                              strokeDasharray="6 6"
                              className="animate-flow-fast"
                            />
                            <rect
                              x={tx - 54}
                              y="122"
                              width="108"
                              height="50"
                              rx="14"
                              fill="#FFFFFF"
                              stroke="rgba(24,21,18,0.12)"
                            />
                            <text x={tx} y="145" textAnchor="middle" fill="#181512" className="text-[10px] font-mono font-semibold">
                              us-east-1{['a', 'b', 'c'][i]}
                            </text>
                            <text x={tx} y="161" textAnchor="middle" fill="#FF5400" className="text-[9px] font-mono">
                              {['18ms · 42%', '14ms · 38%', '21ms · 44%'][i]}
                            </text>
                          </g>
                        ))}
                      </svg>
                    )}
                  </div>

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => onNavigate(stage.targetTab)}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {stage.actionLabel}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <button
                type="button"
                key={stage.id}
                onClick={() => setOpenStage(idx)}
                className="lg:w-28 rounded-[28px] bg-[#F4F4F5] hover:bg-[#EAEBEC] transition-colors py-6 px-4 flex lg:flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <span className="text-[11px] font-mono text-[#5C5854]">0{idx + 1}</span>
                <span className="font-mono text-xs tracking-[0.28em] text-[#181512] lg:[writing-mode:vertical-rl] lg:rotate-180 uppercase">
                  OPEN
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="relative rounded-[32px] overflow-hidden bg-[#5197CD] h-[380px] sm:h-[440px] flex flex-col items-center justify-center text-center px-6">
          <img
            src="/images/showcase-server-racks.jpg"
            alt="Cloud infrastructure server racks"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#3E88C2]/85 via-[#3E88C2]/50 to-[#181512]/40" />

          <div className="hidden sm:block absolute top-0 left-0 w-24 h-12 bg-white rounded-br-3xl" />
          <div className="hidden sm:block absolute top-0 left-[44%] w-16 h-12 bg-white rounded-b-3xl" />
          <div className="hidden sm:block absolute top-0 right-0 w-20 h-14 bg-white rounded-bl-3xl" />
          <div className="hidden sm:block absolute bottom-0 left-0 w-64 h-12 bg-white rounded-tr-3xl" />
          <div className="hidden sm:block absolute bottom-0 left-[54%] w-16 h-12 bg-white rounded-t-2xl" />
          <div className="hidden sm:block absolute bottom-0 right-0 w-14 h-12 bg-white rounded-tl-2xl" />

          <div className="relative z-10 max-w-2xl -mt-8">
            <h2 className="text-3xl sm:text-5xl font-normal tracking-[-0.025em] leading-[1.06] text-white uppercase mb-6">
              SIMULATE CLOUDS
              <br />
              THAT SCALE
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('benchmark')}
                className="px-6 py-2.5 rounded-full border border-white/65 bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Run A/B Benchmark
              </button>
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="px-6 py-2.5 rounded-full bg-white hover:bg-[#FEF7D6] text-[#181512] text-xs font-semibold shadow-lg transition-colors cursor-pointer"
              >
                Launch Simulator
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
