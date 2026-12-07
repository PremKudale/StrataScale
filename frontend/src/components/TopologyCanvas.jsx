import React, { useState } from 'react';
import {
  Cpu,
  Globe,
  Network,
  AlertTriangle,
  Skull,
  Server,
  Clock,
  Activity,
  Plus,
  LogOut,
  ArrowUpCircle,
  PauseCircle,
  PlayCircle,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { LOAD_BALANCERS, STATE_STYLES, TIER_OPTIONS } from '../constants';

const AZ_LIST = ['us-east-1a', 'us-east-1b', 'us-east-1c'];

export default function TopologyCanvas({
  nodes,
  config,
  metrics,
  degradedAzs,
  onKillNode,
  onNodeAction,
  onAddNode,
  onToggleAz,
}) {
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const lbMeta = LOAD_BALANCERS.find((lb) => lb.id === config.load_balancer) || LOAD_BALANCERS[0];

  const nodesByAz = {
    'us-east-1a': nodes.filter((n) => n.az === 'us-east-1a'),
    'us-east-1b': nodes.filter((n) => n.az === 'us-east-1b'),
    'us-east-1c': nodes.filter((n) => n.az === 'us-east-1c'),
  };

  const totalRouted = Math.max(
    1,
    nodes.reduce((acc, n) => acc + (n.recent_routed || 0), 0)
  );

  return (
    <div className="rounded-[28px] bg-[#F4F4F5] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white border border-black/5 flex items-center justify-center text-[#181512]">
            <Network className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[#181512]">
              Multi-AZ Cluster Topology & Live Traffic Mesh
            </h2>
            <p className="text-xs text-[#5C5854]">
              Click any AZ to toggle network fault · Click any instance to cordon, upgrade, stress, or kill
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {TIER_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onAddNode(t.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-[#181512] hover:text-white border border-black/10 text-[#181512] font-medium transition-colors cursor-pointer"
              title={`Provision ${t.label}`}
            >
              <Plus className="w-3 h-3 text-[#FF5400]" />
              {t.id.split('-')[0]}
            </button>
          ))}
          <span className="px-3.5 py-1.5 rounded-full bg-[#181512] text-white font-medium num-display ml-1">
            Tick #{metrics.tick}
          </span>
        </div>
      </div>

      <div className="relative flex flex-col items-center mb-1">
        <div className="flex flex-wrap items-center justify-center gap-3 z-10">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-black/5 shadow-2xs">
            <Globe className="w-4 h-4 text-[#2563EB] animate-spin" style={{ animationDuration: '16s' }} />
            <div>
              <div className="text-[11px] text-[#5C5854]">Edge Ingress</div>
              <div className="text-sm font-medium num-display text-[#181512]">
                {metrics.incoming_rps.toFixed(1)} req/s
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center text-[#FF5400] text-xs">
            <span className="w-7 h-[2px] bg-[#FF5400]" />
            <span className="ml-0.5">&gt;</span>
          </div>

          <div className="flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-[#181512] text-white shadow-md">
            <Activity className="w-4 h-4 text-[#FF5400] animate-pulse" />
            <div>
              <div className="text-[11px] text-white/65">Dynamic Load Balancer</div>
              <div className="text-sm font-medium">{lbMeta.label}</div>
            </div>
          </div>
        </div>

        <svg viewBox="0 0 900 58" className="w-full h-12 overflow-visible pointer-events-none">
          {AZ_LIST.map((az, idx) => {
            const targetX = idx === 0 ? 150 : idx === 1 ? 450 : 750;
            const azNodes = nodesByAz[az];
            const azTraffic = azNodes.reduce((s, n) => s + (n.recent_routed || 0), 0);
            const share = azTraffic / totalRouted;
            const degraded = degradedAzs.includes(az);
            const strokeColor = degraded
              ? '#E11D48'
              : share > 0.36
                ? '#FF5400'
                : share > 0.1
                  ? '#2563EB'
                  : '#A1A1AA';
            const strokeWidth = Math.max(1.5, Math.min(4.5, 1.4 + share * 8.0));

            return (
              <g key={az}>
                <path
                  d={`M 450 2 C 450 30, ${targetX} 24, ${targetX} 55`}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity="0.18"
                  strokeWidth={strokeWidth + 2}
                />
                <path
                  d={`M 450 2 C 450 30, ${targetX} 24, ${targetX} 55`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray="7 7"
                  className={azTraffic > 0 ? 'animate-flow-fast' : ''}
                />
                <circle cx={targetX} cy="54" r="3.5" fill={strokeColor} />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {AZ_LIST.map((az, idx) => {
          const azNodes = nodesByAz[az];
          const isDegraded = degradedAzs.includes(az);
          const azRps = azNodes.reduce((sum, n) => sum + (n.recent_routed || 0), 0);
          const azTint = idx === 0 ? 'bg-[#E3EEFF]/60' : idx === 1 ? 'bg-[#FEF7D6]/60' : 'bg-[#FDE9DF]/60';

          return (
            <div
              key={az}
              className={`rounded-2xl border p-3.5 transition-colors ${
                isDegraded ? 'bg-rose-50 border-rose-300' : `${azTint} border-black/5`
              }`}
            >
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-black/10">
                <button
                  type="button"
                  onClick={() => onToggleAz(az, isDegraded)}
                  title={isDegraded ? `Click to recover ${az}` : `Click to inject +110ms AZ fault on ${az}`}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDegraded ? 'bg-rose-600 animate-ping' : 'bg-emerald-600'
                    }`}
                  />
                  <span className="text-xs font-mono font-medium text-[#181512] group-hover:underline">
                    {az}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-white/80 text-[#181512] border border-black/10">
                    {azNodes.length} VM{azNodes.length === 1 ? '' : 's'}
                  </span>
                  {azNodes.some((n) => n.state === 'provisioning') && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-blue-600 text-white animate-pulse">
                      +Booting
                    </span>
                  )}
                  {isDegraded && (
                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                      <AlertTriangle className="w-3 h-3" /> +110ms
                    </span>
                  )}
                </button>
                <span className="text-xs font-medium num-display text-[#181512]">
                  {azRps} req/t
                </span>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                {azNodes.length === 0 ? (
                  <div className="text-center py-8 text-xs text-[#5C5854] italic">
                    No nodes scheduled in {az}
                  </div>
                ) : (
                  [...azNodes]
                    .sort((a, b) => {
                      const rank = { provisioning: 0, overloaded: 1, healthy: 2, cordoned: 3, draining: 4, failed: 5 };
                      return (rank[a.state] ?? 9) - (rank[b.state] ?? 9);
                    })
                    .map((node) => {
                      const style = STATE_STYLES[node.state] || STATE_STYLES.healthy;
                      const isSelected = selectedNodeId === node.id;

                      return (
                        <button
                          type="button"
                          key={node.id}
                          onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                          className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer shadow-2xs ${style.border} ${
                            isSelected ? 'ring-2 ring-[#FF5400]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
                              <span className="text-xs font-semibold text-[#181512] truncate">
                                {node.name}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full border uppercase ${style.badge}`}
                            >
                              {node.state === 'provisioning'
                                ? `boot ${node.boot_remaining_ticks}t`
                                : node.state}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-[#5C5854] mb-1.5">
                            <span className="w-7">CPU</span>
                            <div className="flex-1 h-1.5 rounded-full bg-black/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${style.bar} transition-all duration-300`}
                                style={{ width: `${Math.min(100, node.cpu_util)}%` }}
                              />
                            </div>
                            <span className="w-9 text-right font-semibold num-display text-[#181512]">
                              {node.cpu_util.toFixed(0)}%
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#5C5854] mt-1">
                            <span>
                              Act {node.active_requests}/{node.max_concurrency} · Q {node.queued_requests}
                            </span>
                            <span
                              className={
                                node.avg_latency_ms > config.sla_latency_ms
                                  ? 'text-[#FF5400] font-semibold num-display'
                                  : 'text-[#2563EB] font-semibold num-display'
                              }
                            >
                              {node.avg_latency_ms.toFixed(0)}ms · +{node.recent_routed}
                            </span>
                          </div>
                        </button>
                      );
                    })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedNode && (
        <div className="mt-4 rounded-2xl bg-white border border-black/10 p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-[#FF5400]" />
                <span className="font-semibold text-sm text-[#181512]">{selectedNode.name}</span>
                <span className="text-[#5C5854] font-mono">({selectedNode.tier})</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#181512]">
                <Cpu className="w-3.5 h-3.5 text-[#2563EB]" />
                {selectedNode.vcpu} vCPU / {selectedNode.memory_gb}GB RAM
              </div>
              <div className="flex items-center gap-1.5 text-[#181512]">
                <Clock className="w-3.5 h-3.5 text-[#FF5400]" />
                p95 <span className="num-display font-semibold">{selectedNode.p95_latency_ms.toFixed(1)}ms</span>
              </div>
              <div className="text-emerald-700 font-medium">
                Served {selectedNode.requests_served} · Dropped {selectedNode.requests_dropped}
              </div>
              <div className="text-[#5C5854]">
                {selectedNode.power_watts.toFixed(0)}W · ${selectedNode.hourly_cost}/hr
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5">
            {selectedNode.state === 'failed' ? (
              <button
                type="button"
                onClick={() => onNodeAction(selectedNode.id, 'revive')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Revive Instance
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNodeAction(selectedNode.id, 'upgrade')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E3EEFF] hover:bg-[#181512] hover:text-white text-[#181512] text-xs font-medium transition-colors cursor-pointer"
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  Upgrade Tier (Scale Up)
                </button>

                {selectedNode.state === 'cordoned' ? (
                  <button
                    type="button"
                    onClick={() => onNodeAction(selectedNode.id, 'uncordon')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-800 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Uncordon (Resume Traffic)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNodeAction(selectedNode.id, 'cordon')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF7D6] hover:bg-[#181512] hover:text-white text-[#181512] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                    Cordon (Pause Routing)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNodeAction(selectedNode.id, 'stress')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FDE9DF] hover:bg-[#FF5400] hover:text-white text-[#181512] text-xs font-medium transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Inject CPU Stress (+42%)
                </button>

                {selectedNode.state !== 'draining' && (
                  <button
                    type="button"
                    onClick={() => onNodeAction(selectedNode.id, 'drain')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#181512] hover:text-white text-[#181512] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Graceful Drain
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onKillNode(selectedNode.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors cursor-pointer ml-auto"
                >
                  <Skull className="w-3.5 h-3.5" />
                  Kill Instance
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
