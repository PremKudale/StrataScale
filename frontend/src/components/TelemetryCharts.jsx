import React, { useState } from 'react';

function MultiLineSvgChart({
  title,
  subtitle,
  data,
  series,
  height = 175,
  thresholdLine = null,
  unit = '',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hiddenKeys, setHiddenKeys] = useState([]);

  const toggleSeries = (key) => {
    setHiddenKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const visibleSeries = series.filter((s) => !hiddenKeys.includes(s.key));
  const activeSeries = visibleSeries.length > 0 ? visibleSeries : series;

  const w = 560;
  const h = height;
  const pad = { top: 14, right: 16, bottom: 24, left: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  if (!data || data.length === 0) {
    return (
      <div className="rounded-[24px] bg-white border border-black/10 p-4 h-[230px] flex items-center justify-center text-[#5C5854] text-xs">
        Waiting for telemetry ticks...
      </div>
    );
  }

  let maxVal = 10;
  for (const row of data) {
    for (const s of activeSeries) {
      const v = row[s.key] ?? 0;
      if (v > maxVal) maxVal = v;
    }
  }
  if (thresholdLine && thresholdLine.value > maxVal) {
    maxVal = thresholdLine.value * 1.1;
  }
  maxVal = Math.ceil(maxVal * 1.12);

  const xAt = (i) =>
    data.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW;
  const yAt = (v) => pad.top + plotH - (Math.min(maxVal, Math.max(0, v)) / maxVal) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxVal * f));

  const buildPath = (key) =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d[key] ?? 0).toFixed(1)}`)
      .join(' ');

  const hovered = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;

  return (
    <div className="rounded-[24px] bg-white border border-black/10 p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#181512]">{title}</h3>
          <p className="text-[11px] text-[#5C5854]">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {series.map((s) => {
            const isHidden = hiddenKeys.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key)}
                title="Click to toggle series"
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono transition-all cursor-pointer border ${
                  isHidden
                    ? 'opacity-40 bg-slate-50 border-black/5 line-through'
                    : 'bg-[#F4F4F5] border-black/5 text-[#181512]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * w;
            const frac = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
            const idx = Math.round(frac * (data.length - 1));
            setHoverIdx(idx);
          }}
        >
          {yTicks.map((tv) => {
            const y = yAt(tv);
            return (
              <g key={tv}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={w - pad.right}
                  y2={y}
                  stroke="rgba(24,21,18,0.08)"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#71717A] text-[9px] font-mono"
                >
                  {tv}
                </text>
              </g>
            );
          })}

          {thresholdLine && (
            <g>
              <line
                x1={pad.left}
                y1={yAt(thresholdLine.value)}
                x2={w - pad.right}
                y2={yAt(thresholdLine.value)}
                stroke={thresholdLine.color}
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <text
                x={w - pad.right - 2}
                y={yAt(thresholdLine.value) - 4}
                textAnchor="end"
                fill={thresholdLine.color}
                className="text-[9px] font-mono font-semibold"
              >
                {thresholdLine.label} ({thresholdLine.value}
                {unit})
              </text>
            </g>
          )}

          {activeSeries.map((s) => {
            const path = buildPath(s.key);
            return (
              <g key={s.key}>
                {s.area && data.length > 1 && (
                  <path
                    d={`${path} L ${xAt(data.length - 1).toFixed(1)} ${yAt(0).toFixed(1)} L ${xAt(0).toFixed(1)} ${yAt(0).toFixed(1)} Z`}
                    fill={s.color}
                    fillOpacity="0.10"
                  />
                )}
                <path
                  d={path}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width || 2}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {hovered && hoverIdx !== null && (
            <g>
              <line
                x1={xAt(hoverIdx)}
                y1={pad.top}
                x2={xAt(hoverIdx)}
                y2={h - pad.bottom}
                stroke="rgba(24,21,18,0.28)"
                strokeWidth="1"
              />
              {activeSeries.map((s) => (
                <circle
                  key={s.key}
                  cx={xAt(hoverIdx)}
                  cy={yAt(hovered[s.key] ?? 0)}
                  r="3.5"
                  fill={s.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          )}

          {[0, Math.floor((data.length - 1) / 2), data.length - 1]
            .filter((v, idx, arr) => arr.indexOf(v) === idx)
            .map((idx) => (
              <text
                key={idx}
                x={xAt(idx)}
                y={h - 6}
                textAnchor="middle"
                className="fill-[#71717A] text-[9px] font-mono"
              >
                t={data[idx].tick}
              </text>
            ))}
        </svg>

        {hovered && (
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-mono bg-[#F4F4F5] border border-black/5 rounded-xl px-3 py-1.5">
            <span className="text-[#5C5854]">Tick #{hovered.tick}</span>
            {activeSeries.map((s) => (
              <span key={s.key} style={{ color: s.color }} className="font-semibold">
                {s.label}: {Number(hovered[s.key] ?? 0).toFixed(1)}
                {unit}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TelemetryCharts({ history, slaTarget }) {
  const recent = history.slice(-90);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <MultiLineSvgChart
        title="Workload Arrival, Holt Forecast & Throughput"
        subtitle="Click any legend pill to isolate curves · Hover chart for tick values"
        data={recent}
        unit=" req/s"
        series={[
          { key: 'incoming_rps', label: 'Incoming', color: '#2563EB', area: true, width: 2.2 },
          { key: 'predicted_rps', label: 'Predicted', color: '#7C3AED', dashed: true, width: 1.8 },
          { key: 'processed_rps', label: 'Processed', color: '#059669', width: 1.7 },
          { key: 'dropped_rps', label: 'Dropped', color: '#FF5400', width: 1.8 },
        ]}
      />

      <MultiLineSvgChart
        title="Tail Latency Distribution vs SLA Target"
        subtitle="p99, p95 & mean response times with non-linear saturation curve"
        data={recent}
        unit="ms"
        thresholdLine={{ value: slaTarget, label: 'SLA Target', color: '#FF5400' }}
        series={[
          { key: 'p99_latency_ms', label: 'p99', color: '#E11D48', width: 1.6, dashed: true },
          { key: 'p95_latency_ms', label: 'p95', color: '#FF5400', area: true, width: 2.2 },
          { key: 'avg_latency_ms', label: 'Avg', color: '#2563EB', width: 1.8 },
        ]}
      />

      <MultiLineSvgChart
        title="Cluster CPU & Memory Pressure"
        subtitle="Mean resource utilization across healthy routable instances"
        data={recent}
        unit="%"
        thresholdLine={{ value: 75, label: 'Contention Knee', color: '#E11D48' }}
        series={[
          { key: 'avg_cpu_util', label: 'CPU %', color: '#181512', area: true, width: 2.2 },
          { key: 'avg_mem_util', label: 'Mem %', color: '#2563EB', width: 1.8 },
        ]}
      />

      <MultiLineSvgChart
        title="Auto-Scaling Elasticity & Queue Depth"
        subtitle="Live active fleet size, provisioning VMs & total queued requests"
        data={recent}
        series={[
          { key: 'active_nodes', label: 'Active Nodes', color: '#059669', area: true, width: 2.2 },
          { key: 'provisioning_nodes', label: 'Booting', color: '#7C3AED', width: 1.8 },
          { key: 'total_queue_depth', label: 'Queue Depth', color: '#FF5400', width: 1.7 },
        ]}
      />
    </div>
  );
}
