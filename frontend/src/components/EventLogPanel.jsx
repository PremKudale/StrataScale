import React, { useState } from 'react';
import {
  Terminal,
  ArrowUpRight,
  ArrowDownRight,
  AlertOctagon,
  HeartPulse,
  Zap,
  Activity,
  Bookmark,
} from 'lucide-react';

const EVENT_BADGE = {
  scale_out: { icon: ArrowUpRight, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', label: 'Scale Out' },
  scale_in: { icon: ArrowDownRight, cls: 'text-blue-700 bg-blue-50 border-blue-200', label: 'Scale In' },
  chaos_kill: { icon: AlertOctagon, cls: 'text-rose-700 bg-rose-50 border-rose-200', label: 'Chaos Kill' },
  az_outage: { icon: AlertOctagon, cls: 'text-orange-700 bg-orange-50 border-orange-200', label: 'AZ Impair' },
  az_recover: { icon: HeartPulse, cls: 'text-teal-700 bg-teal-50 border-teal-200', label: 'AZ Recover' },
  spike_injected: { icon: Zap, cls: 'text-[#FF5400] bg-orange-50 border-orange-200', label: 'Burst / Stress' },
  self_heal: { icon: HeartPulse, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200', label: 'Self Heal' },
};

export default function EventLogPanel({
  events,
  traces,
  summary,
  bookmarks,
  onBookmarkRun,
  onClearBookmarks,
}) {
  const [view, setView] = useState('traces');
  const [traceFilter, setTraceFilter] = useState('all');

  const filteredTraces = (traces || []).filter((t) => {
    if (traceFilter === 'slow') return t.status === 'SLA BREACH';
    if (traceFilter === 'shed') return t.status === '503 SHED';
    return true;
  });

  return (
    <div className="rounded-[24px] bg-[#F4F4F5] p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setView('traces')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              view === 'traces' ? 'bg-[#181512] text-white' : 'bg-white text-[#5C5854] hover:text-[#181512]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Live Request Stream ({traces?.length || 0})
          </button>

          <button
            type="button"
            onClick={() => setView('events')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              view === 'events' ? 'bg-[#181512] text-white' : 'bg-white text-[#5C5854] hover:text-[#181512]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Scaling & Fault Events ({events?.length || 0})
          </button>

          <button
            type="button"
            onClick={() => setView('bookmarks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              view === 'bookmarks' ? 'bg-[#181512] text-white' : 'bg-white text-[#5C5854] hover:text-[#181512]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Saved Run Snapshots ({bookmarks?.length || 0})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#5C5854]">
          {summary && (
            <div className="hidden sm:flex items-center gap-3">
              <span>
                Outs <strong className="text-emerald-700 num-display">{summary.scale_out_count}</strong>
              </span>
              <span>
                Ins <strong className="text-blue-700 num-display">{summary.scale_in_count}</strong>
              </span>
              <span>
                Osc <strong className="text-[#FF5400] num-display">{summary.oscillation_index.toFixed(2)}</strong>
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onBookmarkRun}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF5400] hover:bg-[#181512] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Bookmark className="w-3 h-3" />
            Bookmark Snapshot
          </button>
        </div>
      </div>

      {view === 'traces' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px]">
            {[
              ['all', 'All Requests'],
              ['slow', 'SLA Breaches'],
              ['shed', '503 Dropped'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTraceFilter(id)}
                className={`px-2.5 py-1 rounded-full font-medium cursor-pointer transition-colors ${
                  traceFilter === id
                    ? 'bg-[#FF5400] text-white'
                    : 'bg-white text-[#5C5854] hover:text-[#181512]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {filteredTraces.length === 0 ? (
              <div className="rounded-2xl bg-white text-xs text-[#5C5854] py-8 text-center">
                No matching live request traces yet — press Start or Step to stream real-time dispatches.
              </div>
            ) : (
              filteredTraces.map((tr, i) => (
                <div
                  key={`${tr.req_id}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-black/5 px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-[#5C5854]">{tr.req_id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E3EEFF] text-[#181512] text-[10px] font-medium">
                      {tr.profile}
                    </span>
                    <span className="text-[#181512] font-medium">{tr.node_name}</span>
                    <span className="font-mono text-[11px] text-[#5C5854]">{tr.az}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="num-display font-medium text-[#181512]">
                      {tr.latency_ms > 0 ? `${tr.latency_ms} ms` : '-'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                        tr.status === '200 OK'
                          ? 'bg-emerald-50 text-emerald-700'
                          : tr.status === 'SLA BREACH'
                            ? 'bg-orange-50 text-[#FF5400]'
                            : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {tr.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {view === 'events' && (
        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
          {!events || events.length === 0 ? (
            <div className="rounded-2xl bg-white text-xs text-[#5C5854] py-8 text-center">
              No scaling or fault events yet — press Start or trigger an action above.
            </div>
          ) : (
            events.map((ev, i) => {
              const meta = EVENT_BADGE[ev.action] || EVENT_BADGE.scale_out;
              const Icon = meta.icon;
              return (
                <div
                  key={`${ev.tick}-${ev.action}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-black/5 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] text-[#5C5854]">{ev.timestamp_sim}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-medium ${meta.cls}`}
                    >
                      <Icon className="w-3 h-3" />
                      {meta.label}
                    </span>
                    <span className="text-[#181512] truncate">{ev.reason}</span>
                  </div>
                  <span className="text-[11px] text-[#5C5854] shrink-0">
                    Fleet -&gt; <strong className="text-[#181512] num-display">{ev.nodes_after}</strong>
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}

      {view === 'bookmarks' && (
        <div className="space-y-2">
          {bookmarks?.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClearBookmarks}
                className="text-[11px] text-[#5C5854] hover:text-rose-600 cursor-pointer"
              >
                Clear All Bookmarks
              </button>
            </div>
          )}
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {!bookmarks || bookmarks.length === 0 ? (
              <div className="rounded-2xl bg-white text-xs text-[#5C5854] py-8 text-center">
                Run a strategy for 20+ ticks, click <strong>Bookmark Snapshot</strong>, switch policies, and compare your live runs side-by-side!
              </div>
            ) : (
              bookmarks.map((b, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-white border border-black/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#181512]">
                      {b.lb} + {b.scaler}
                    </div>
                    <div className="text-[11px] text-[#5C5854]">
                      {b.pattern} · Tick #{b.tick} · {b.nodes} active nodes
                    </div>
                  </div>
                  <div className="flex items-center gap-4 num-display text-xs">
                    <span className="text-emerald-700 font-semibold">{b.sla}% SLA</span>
                    <span className="text-[#FF5400] font-semibold">{b.p95}ms p95</span>
                    <span className="text-[#2563EB] font-semibold">${b.cost1k}/1k</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
