import React, { useState } from 'react';
import { FlaskConical, Play, Trophy, Award, DollarSign, Clock, Plus, X, ArrowUpDown } from 'lucide-react';
import { AUTO_SCALERS, LOAD_BALANCERS, TRAFFIC_PATTERNS } from '../constants';

const PALETTE = ['#E11D48', '#FF5400', '#2563EB', '#7C3AED', '#059669', '#0EA5E9', '#D97706'];

const DEFAULT_SCENARIOS = [
  { name: 'Static + Round Robin', load_balancer: 'round_robin', auto_scaler: 'none' },
  { name: 'Reactive + Least Conn', load_balancer: 'least_connections', auto_scaler: 'reactive_threshold' },
  { name: 'Predictive + P2C', load_balancer: 'power_of_two_choices', auto_scaler: 'predictive_forecast' },
  { name: 'Queue SLO + Least Latency', load_balancer: 'least_response_time', auto_scaler: 'queue_slo' },
  { name: 'Hybrid Cost-Aware + Adaptive AI', load_balancer: 'adaptive_ai_score', auto_scaler: 'hybrid_cost_aware' },
];

function OverlayChart({ title, seriesList, unit = '', threshold = null }) {
  const w = 540;
  const h = 190;
  const pad = { top: 14, right: 16, bottom: 24, left: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  let maxVal = 10;
  for (const s of seriesList) {
    for (const v of s.values) {
      if (v > maxVal) maxVal = v;
    }
  }
  if (threshold && threshold > maxVal) maxVal = threshold * 1.1;
  maxVal = Math.ceil(maxVal * 1.1);

  const count = seriesList[0]?.values.length || 1;
  const xAt = (i) => (count === 1 ? pad.left : pad.left + (i / (count - 1)) * plotW);
  const yAt = (v) => pad.top + plotH - (Math.min(maxVal, Math.max(0, v)) / maxVal) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxVal * f));

  return (
    <div className="rounded-[24px] bg-white border border-black/10 p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#181512]">{title}</h4>
        <div className="flex flex-wrap gap-3 text-[10px] font-mono">
          {seriesList.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5 text-[#181512]">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
        {yTicks.map((tv) => (
          <g key={tv}>
            <line
              x1={pad.left}
              y1={yAt(tv)}
              x2={w - pad.right}
              y2={yAt(tv)}
              stroke="rgba(24,21,18,0.08)"
              strokeDasharray="3 3"
            />
            <text
              x={pad.left - 6}
              y={yAt(tv) + 3}
              textAnchor="end"
              className="fill-[#71717A] text-[9px] font-mono"
            >
              {tv}
              {unit}
            </text>
          </g>
        ))}

        {threshold && (
          <line
            x1={pad.left}
            y1={yAt(threshold)}
            x2={w - pad.right}
            y2={yAt(threshold)}
            stroke="#FF5400"
            strokeWidth="1.4"
            strokeDasharray="6 4"
          />
        )}

        {seriesList.map((s) => {
          const d = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={s.name}
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

export default function BenchmarkLab() {
  const [params, setParams] = useState({
    seed: 42,
    ticks: 120,
    traffic_pattern: 'flash_crowd',
    base_rps: 60,
    peak_rps: 320,
    sla_latency_ms: 180,
    initial_nodes: 4,
    min_nodes: 2,
    max_nodes: 16,
  });
  const [scenarios, setScenarios] = useState(DEFAULT_SCENARIOS);
  const [customLb, setCustomLb] = useState('weighted_round_robin');
  const [customAs, setCustomAs] = useState('hybrid_cost_aware');
  const [sortKey, setSortKey] = useState('sla_compliance_pct');
  const [sortAsc, setSortAsc] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const addCustomScenario = () => {
    const lbShort = LOAD_BALANCERS.find((l) => l.id === customLb)?.short || customLb;
    const asShort = AUTO_SCALERS.find((a) => a.id === customAs)?.short || customAs;
    const name = `${asShort} + ${lbShort}`;
    if (scenarios.some((s) => s.name === name)) return;
    setScenarios([...scenarios, { name, load_balancer: customLb, auto_scaler: customAs }]);
  };

  const removeScenario = (idx) => {
    if (scenarios.length <= 2) return;
    setScenarios(scenarios.filter((_, i) => i !== idx));
  };

  const runBenchmark = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...params, scenarios }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Benchmark request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key !== 'sla_compliance_pct');
    }
  };

  const sortedResults = result
    ? [...result.results].sort((a, b) =>
        sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]
      )
    : [];

  const bestSla = result
    ? [...result.results].sort((a, b) => b.sla_compliance_pct - a.sla_compliance_pct)[0]
    : null;
  const bestCost = result
    ? [...result.results].sort((a, b) => a.cost_per_1k_requests - b.cost_per_1k_requests)[0]
    : null;
  const bestLat = result
    ? [...result.results].sort((a, b) => a.p95_latency_ms - b.p95_latency_ms)[0]
    : null;

  return (
    <div className="space-y-6 py-4">
      <div className="rounded-[32px] bg-[#E3EEFF]/70 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF5400] font-semibold">
              Deterministic A/B Evaluation
            </span>
            <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-[#181512]">
              Comparative Strategy Benchmark Lab
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5854] max-w-2xl">
              Compose your own Load Balancer x Auto-Scaler lineup and replay the exact same seeded
              traffic trace across every strategy.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={runBenchmark}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF5400] hover:bg-[#181512] disabled:opacity-50 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            {loading ? `Running ${scenarios.length}x${params.ticks} Ticks...` : `Run ${scenarios.length}-Strategy Benchmark`}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">Traffic Trace</label>
            <select
              value={params.traffic_pattern}
              onChange={(e) => setParams({ ...params, traffic_pattern: e.target.value })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs text-[#181512]"
            >
              {TRAFFIC_PATTERNS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">Duration (Ticks)</label>
            <input
              type="number"
              min="30"
              max="300"
              value={params.ticks}
              onChange={(e) => setParams({ ...params, ticks: Number(e.target.value) })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-mono text-[#181512]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">Base RPS</label>
            <input
              type="number"
              min="10"
              max="400"
              value={params.base_rps}
              onChange={(e) => setParams({ ...params, base_rps: Number(e.target.value) })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-mono text-[#181512]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">Peak RPS</label>
            <input
              type="number"
              min="20"
              max="1000"
              value={params.peak_rps}
              onChange={(e) => setParams({ ...params, peak_rps: Number(e.target.value) })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-mono text-[#181512]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">SLA Target (ms)</label>
            <input
              type="number"
              min="40"
              max="600"
              value={params.sla_latency_ms}
              onChange={(e) => setParams({ ...params, sla_latency_ms: Number(e.target.value) })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-mono text-[#181512]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5854] mb-1">Random Seed</label>
            <input
              type="number"
              min="0"
              max="99999"
              value={params.seed}
              onChange={(e) => setParams({ ...params, seed: Number(e.target.value) })}
              className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-mono text-[#181512]"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white/80 border border-black/5 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#181512]">
              Active Strategy Lineup ({scenarios.length})
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={customLb}
                onChange={(e) => setCustomLb(e.target.value)}
                className="rounded-full bg-[#F4F4F5] px-3 py-1 text-xs text-[#181512]"
              >
                {LOAD_BALANCERS.map((l) => (
                  <option key={l.id} value={l.id}>
                    LB: {l.short}
                  </option>
                ))}
              </select>
              <select
                value={customAs}
                onChange={(e) => setCustomAs(e.target.value)}
                className="rounded-full bg-[#F4F4F5] px-3 py-1 text-xs text-[#181512]"
              >
                {AUTO_SCALERS.map((a) => (
                  <option key={a.id} value={a.id}>
                    Scaler: {a.short}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addCustomScenario}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" /> Add Pair
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {scenarios.map((s, idx) => (
              <span
                key={s.name}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black/10 text-xs font-medium text-[#181512]"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                />
                {s.name}
                {scenarios.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeScenario(idx)}
                    className="text-[#5C5854] hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
            Error: {error}
          </div>
        )}
      </div>

      {!result ? (
        <div className="rounded-[28px] bg-[#F4F4F5] p-14 text-center">
          <FlaskConical className="w-10 h-10 text-[#5C5854] mx-auto mb-3" />
          <p className="text-sm text-[#181512] font-semibold">
            Click &ldquo;Run Benchmark&rdquo; to evaluate your lineup side-by-side
          </p>
          <p className="text-xs text-[#5C5854] mt-1">
            Compares SLA compliance, p95/p99 tail latency, drop rate, $/1k requests, energy (kWh), and scaling oscillation.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-[24px] bg-[#FEF7D6] p-5 flex items-center gap-4">
              <Trophy className="w-8 h-8 text-[#181512] shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#5C5854] font-semibold">
                  Highest SLA Compliance
                </div>
                <div className="text-sm font-bold text-[#181512]">{bestSla?.name}</div>
                <div className="text-xs font-mono font-semibold text-emerald-700">
                  {bestSla?.sla_compliance_pct.toFixed(2)}% SLA
                </div>
              </div>
            </div>

            <div className="rounded-[24px] bg-[#FDE9DF] p-5 flex items-center gap-4">
              <Clock className="w-8 h-8 text-[#FF5400] shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#5C5854] font-semibold">
                  Lowest p95 Tail Latency
                </div>
                <div className="text-sm font-bold text-[#181512]">{bestLat?.name}</div>
                <div className="text-xs font-mono font-semibold text-[#FF5400]">
                  {bestLat?.p95_latency_ms.toFixed(1)} ms avg p95
                </div>
              </div>
            </div>

            <div className="rounded-[24px] bg-[#F7EBF1] p-5 flex items-center gap-4">
              <DollarSign className="w-8 h-8 text-[#181512] shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#5C5854] font-semibold">
                  Best Cost Efficiency
                </div>
                <div className="text-sm font-bold text-[#181512]">{bestCost?.name}</div>
                <div className="text-xs font-mono font-semibold text-[#2563EB]">
                  ${bestCost?.cost_per_1k_requests.toFixed(4)} / 1k reqs
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] bg-white border border-black/10 overflow-x-auto shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/10 text-[10px] uppercase tracking-wider text-[#5C5854] bg-[#F4F4F5]">
                  <th className="py-3.5 px-5">Strategy</th>
                  {[
                    ['sla_compliance_pct', 'SLA %'],
                    ['p95_latency_ms', 'Avg / p95 / p99 (ms)'],
                    ['drop_rate_pct', 'Drop %'],
                    ['total_cost_usd', 'Cost ($)'],
                    ['cost_per_1k_requests', '$/1k Req'],
                    ['total_kwh', 'Energy (kWh)'],
                  ].map(([k, label]) => (
                    <th key={k} className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort(k)}
                        className="inline-flex items-center gap-1 hover:text-[#181512] cursor-pointer font-semibold"
                      >
                        {label}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  ))}
                  <th className="py-3.5 px-3">Scale Ops / Osc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 font-mono">
                {sortedResults.map((r) => {
                  const colorIdx = result.results.findIndex((orig) => orig.name === r.name);
                  return (
                    <tr key={r.name} className="hover:bg-[#F4F4F5]/60 transition-colors">
                      <td className="py-3.5 px-5 font-sans font-semibold text-[#181512] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PALETTE[colorIdx % PALETTE.length] }}
                        />
                        {r.name}
                        {bestSla?.name === r.name && (
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-3 font-bold ${
                          r.sla_compliance_pct >= 96
                            ? 'text-emerald-700'
                            : r.sla_compliance_pct >= 88
                              ? 'text-[#FF5400]'
                              : 'text-rose-600'
                        }`}
                      >
                        {r.sla_compliance_pct.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-3 text-[#181512]">
                        {r.avg_latency_ms} /{' '}
                        <span className="text-[#2563EB] font-semibold">{r.p95_latency_ms}</span> /{' '}
                        {r.p99_latency_ms}
                      </td>
                      <td className={`py-3.5 px-3 font-semibold ${r.drop_rate_pct > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {r.drop_rate_pct.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-3 text-[#181512]">${r.total_cost_usd.toFixed(4)}</td>
                      <td className="py-3.5 px-3 text-[#2563EB] font-semibold">
                        ${r.cost_per_1k_requests.toFixed(4)}
                      </td>
                      <td className="py-3.5 px-3 text-[#181512]">{r.total_kwh.toFixed(4)}</td>
                      <td className="py-3.5 px-3 text-[#5C5854]">
                        {r.scale_events} / {r.oscillation_index.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <OverlayChart
              title="p95 Tail Latency Trajectory Comparison"
              unit="ms"
              threshold={params.sla_latency_ms}
              seriesList={result.results.map((r, i) => ({
                name: r.name,
                color: PALETTE[i % PALETTE.length],
                values: r.latency_series,
              }))}
            />

            <OverlayChart
              title="Elastic Fleet Size Trajectory Comparison"
              seriesList={result.results.map((r, i) => ({
                name: r.name,
                color: PALETTE[i % PALETTE.length],
                values: r.node_count_series,
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
