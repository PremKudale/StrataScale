import React from 'react';
import {
  Sliders,
  Flame,
  Skull,
  CloudOff,
  HeartPulse,
  Sparkles,
  Scale,
  Waves,
  Cpu,
  PlusCircle,
  MinusCircle,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  AUTO_SCALERS,
  LOAD_BALANCERS,
  TIER_OPTIONS,
  TRAFFIC_PATTERNS,
  WORKLOAD_PROFILE_MODES,
} from '../constants';

export default function ControlDeck({
  config,
  onUpdateConfig,
  onResetWithConfig,
  onChaos,
  onClusterOp,
  degradedAzs,
}) {
  const updateField = (patch) => {
    onUpdateConfig({ ...config, ...patch });
  };

  const manualEnabled = config.manual_rps_override !== null && config.manual_rps_override !== undefined;

  return (
    <div className="space-y-3.5">
      <div className="rounded-[24px] bg-[#E3EEFF]/65 border border-black/5 p-4 space-y-3.5">
        <div className="flex items-center gap-2 border-b border-black/10 pb-2.5">
          <Scale className="w-4 h-4 text-[#181512]" />
          <h3 className="text-sm font-medium text-[#181512]">Routing & Elasticity</h3>
        </div>

        <div>
          <div className="text-xs font-medium text-[#5C5854] mb-1.5">Load Balancing Algorithm</div>
          <div className="grid grid-cols-2 gap-1.5">
            {LOAD_BALANCERS.map((lb) => {
              const active = config.load_balancer === lb.id;
              return (
                <button
                  key={lb.id}
                  type="button"
                  onClick={() => updateField({ load_balancer: lb.id })}
                  className={`px-2.5 py-2 rounded-xl text-left text-[11px] font-medium transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#181512] text-white border-[#181512] shadow-xs'
                      : 'bg-white/90 text-[#181512] border-black/5 hover:bg-white hover:border-black/20'
                  }`}
                >
                  <div className="truncate">{lb.short}</div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#5C5854] mt-1.5 leading-relaxed">
            {LOAD_BALANCERS.find((l) => l.id === config.load_balancer)?.desc}
          </p>
        </div>

        <div>
          <div className="text-xs font-medium text-[#5C5854] mb-1.5">Auto-Scaling Policy</div>
          <div className="grid grid-cols-2 gap-1.5">
            {AUTO_SCALERS.map((as) => {
              const active = config.auto_scaler === as.id;
              return (
                <button
                  key={as.id}
                  type="button"
                  onClick={() => updateField({ auto_scaler: as.id })}
                  className={`px-2.5 py-2 rounded-xl text-left text-[11px] font-medium transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#FF5400] text-white border-[#FF5400] shadow-xs'
                      : 'bg-white/90 text-[#181512] border-black/5 hover:bg-white hover:border-black/20'
                  }`}
                >
                  <div className="truncate">{as.short}</div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#5C5854] mt-1.5 leading-relaxed">
            {AUTO_SCALERS.find((a) => a.id === config.auto_scaler)?.desc}
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5854] mb-1">Scale-Out VM Tier</label>
          <select
            value={config.default_tier}
            onChange={(e) => updateField({ default_tier: e.target.value })}
            className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-medium text-[#181512] focus:outline-none focus:border-[#FF5400]"
          >
            {TIER_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} · {t.cost}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-[24px] bg-[#FEF7D6]/80 border border-black/5 p-4 space-y-3.5">
        <div className="flex items-center gap-2 border-b border-black/10 pb-2.5">
          <Waves className="w-4 h-4 text-[#181512]" />
          <h3 className="text-sm font-medium text-[#181512]">Workload & Traffic Tuner</h3>
        </div>

        <div>
          <div className="text-xs font-medium text-[#5C5854] mb-1.5">Request Workload Mix</div>
          <div className="grid grid-cols-2 gap-1.5">
            {WORKLOAD_PROFILE_MODES.map((wm) => {
              const active = (config.workload_profile || 'balanced') === wm.id;
              return (
                <button
                  key={wm.id}
                  type="button"
                  onClick={() => updateField({ workload_profile: wm.id })}
                  title={wm.desc}
                  className={`px-2.5 py-1.5 rounded-xl text-left text-[11px] font-medium transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#181512] text-white border-[#181512]'
                      : 'bg-white/90 text-[#181512] border-black/5 hover:bg-white'
                  }`}
                >
                  {wm.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5854] mb-1">Arrival Pattern</label>
          <select
            value={config.traffic_pattern}
            onChange={(e) => updateField({ traffic_pattern: e.target.value })}
            className="w-full rounded-xl bg-white border border-black/10 px-3 py-2 text-xs font-medium text-[#181512] focus:outline-none focus:border-[#FF5400]"
          >
            {TRAFFIC_PATTERNS.map((tp) => (
              <option key={tp.id} value={tp.id}>
                {tp.label}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl bg-white border border-black/5 p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-[#181512]">Manual RPS Override</span>
            <button
              type="button"
              onClick={() =>
                updateField({
                  manual_rps_override: manualEnabled ? null : config.base_rps,
                })
              }
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium cursor-pointer transition-colors ${
                manualEnabled ? 'bg-[#FF5400] text-white' : 'bg-[#F4F4F5] text-[#5C5854]'
              }`}
            >
              {manualEnabled ? 'Manual Live' : 'Auto Curve'}
            </button>
          </div>
          {manualEnabled && (
            <div>
              <div className="flex justify-between text-xs text-[#181512] mb-1">
                <span>Target Rate</span>
                <span className="text-[#FF5400] font-semibold num-display">
                  {Math.round(config.manual_rps_override)} req/s
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="700"
                step="5"
                value={config.manual_rps_override}
                onChange={(e) => updateField({ manual_rps_override: Number(e.target.value) })}
                className="w-full accent-[#FF5400] cursor-pointer"
              />
            </div>
          )}
        </div>

        <div className="space-y-2.5 text-xs text-[#181512]">
          <div>
            <div className="flex justify-between">
              <span className="text-[#5C5854]">Base / Peak RPS</span>
              <span className="font-semibold num-display">
                {config.base_rps} / {config.peak_rps}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <input
                type="range"
                min="15"
                max="200"
                step="5"
                value={config.base_rps}
                onChange={(e) => updateField({ base_rps: Number(e.target.value) })}
                className="accent-[#181512] cursor-pointer"
              />
              <input
                type="range"
                min="80"
                max="800"
                step="10"
                value={config.peak_rps}
                onChange={(e) => updateField({ peak_rps: Number(e.target.value) })}
                className="accent-[#FF5400] cursor-pointer"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between">
              <span className="text-[#5C5854]">SLA Latency Target</span>
              <span className="font-semibold text-[#FF5400] num-display">
                {config.sla_latency_ms} ms
              </span>
            </div>
            <input
              type="range"
              min="60"
              max="500"
              step="10"
              value={config.sla_latency_ms}
              onChange={(e) => updateField({ sla_latency_ms: Number(e.target.value) })}
              className="w-full accent-[#FF5400] cursor-pointer mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between">
                <span className="text-[#5C5854]">Min Fleet</span>
                <span className="font-semibold num-display">{config.min_nodes}</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                value={config.min_nodes}
                onChange={(e) =>
                  updateField({
                    min_nodes: Math.min(Number(e.target.value), config.max_nodes),
                  })
                }
                className="w-full accent-[#181512] cursor-pointer mt-1"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span className="text-[#5C5854]">Max Fleet</span>
                <span className="font-semibold num-display">{config.max_nodes}</span>
              </div>
              <input
                type="range"
                min="3"
                max="30"
                value={config.max_nodes}
                onChange={(e) =>
                  updateField({
                    max_nodes: Math.max(Number(e.target.value), config.min_nodes),
                  })
                }
                className="w-full accent-[#181512] cursor-pointer mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between">
                <span className="text-[#5C5854]">Scale CPU</span>
                <span className="font-semibold num-display">{config.scale_up_cpu_threshold}%</span>
              </div>
              <input
                type="range"
                min="45"
                max="92"
                value={config.scale_up_cpu_threshold}
                onChange={(e) => updateField({ scale_up_cpu_threshold: Number(e.target.value) })}
                className="w-full accent-[#181512] cursor-pointer mt-1"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span className="text-[#5C5854]">Tick Speed</span>
                <span className="font-semibold num-display">{config.tick_interval_ms}ms</span>
              </div>
              <input
                type="range"
                min="150"
                max="1500"
                step="50"
                value={config.tick_interval_ms}
                onChange={(e) => updateField({ tick_interval_ms: Number(e.target.value) })}
                className="w-full accent-[#181512] cursor-pointer mt-1"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onResetWithConfig(config)}
          className="w-full py-2 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
          Re-Seed & Restart Cluster
        </button>
      </div>

      <div className="rounded-[24px] bg-[#F7EBF1] border border-black/5 p-4 space-y-2.5">
        <div className="flex items-center gap-2 border-b border-black/10 pb-2">
          <Cpu className="w-4 h-4 text-[#181512]" />
          <h3 className="text-sm font-medium text-[#181512]">Cluster Operator Actions</h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onClusterOp({ action: 'force_scale_out', count: 2 })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#181512] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
            Scale +2 VMs
          </button>

          <button
            type="button"
            onClick={() => onClusterOp({ action: 'force_scale_in', count: 2 })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#181512] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <MinusCircle className="w-3.5 h-3.5 text-blue-600" />
            Shrink -2 VMs
          </button>

          <button
            type="button"
            onClick={() => onClusterOp({ action: 'rebalance_az' })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#181512] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 text-indigo-600" />
            Rebalance AZs
          </button>

          <button
            type="button"
            onClick={() => onClusterOp({ action: 'flush_queues' })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#181512] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-[#FF5400]" />
            Flush Queues
          </button>
        </div>
      </div>

      <div className="rounded-[24px] bg-[#FDE9DF] border border-black/5 p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-black/10 pb-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF5400]" />
            <h3 className="text-sm font-medium text-[#181512]">Chaos Fault Injection</h3>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChaos({ action: 'inject_spike', magnitude: 3.2 })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#FF5400] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            +3.2x Burst
          </button>

          <button
            type="button"
            onClick={() => onChaos({ action: 'kill_node' })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-rose-600 hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <Skull className="w-3.5 h-3.5" />
            Kill Node
          </button>

          <button
            type="button"
            onClick={() =>
              onChaos({
                action: degradedAzs.includes('us-east-1a') ? 'recover_az' : 'az_outage',
                target: 'us-east-1a',
              })
            }
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-[#181512] hover:text-white border border-black/5 text-[#181512] text-xs font-medium transition-colors cursor-pointer"
          >
            <CloudOff className="w-3.5 h-3.5" />
            {degradedAzs.includes('us-east-1a') ? 'Fix AZ-1a' : 'Degrade AZ-1a'}
          </button>

          <button
            type="button"
            onClick={() => onChaos({ action: 'heal_all' })}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#181512] hover:bg-emerald-700 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            Heal Cluster
          </button>
        </div>
      </div>
    </div>
  );
}
