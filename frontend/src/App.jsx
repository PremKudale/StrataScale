import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Download,
  ArrowUpRight,
  Radio,
} from 'lucide-react';
import LandingPage from './components/LandingPage';
import KpiStrip from './components/KpiStrip';
import TopologyCanvas from './components/TopologyCanvas';
import TelemetryCharts from './components/TelemetryCharts';
import ControlDeck from './components/ControlDeck';
import EventLogPanel from './components/EventLogPanel';
import BenchmarkLab from './components/BenchmarkLab';
import ArchitectureGuide from './components/ArchitectureGuide';

function BrandMonogram() {
  return (
    <svg viewBox="0 0 36 30" className="w-7 h-6 text-[#181512]" fill="currentColor">
      <path d="M2 2H10.5L18 19.5L25.5 2H34L22.5 28H13.5L2 2Z" />
      <rect x="15" y="2" width="6" height="5" rx="1" fill="#FF5400" />
    </svg>
  );
}

const LIVE_PRESETS = [
  {
    label: 'Flash Surge (Adaptive AI)',
    patch: {
      traffic_pattern: 'flash_crowd',
      load_balancer: 'adaptive_ai_score',
      auto_scaler: 'hybrid_cost_aware',
      base_rps: 60,
      peak_rps: 320,
      manual_rps_override: null,
    },
  },
  {
    label: 'Static Collapse Demo',
    patch: {
      traffic_pattern: 'flash_crowd',
      load_balancer: 'round_robin',
      auto_scaler: 'none',
      base_rps: 60,
      peak_rps: 320,
      manual_rps_override: null,
    },
  },
  {
    label: 'Pareto Micro-Bursts',
    patch: {
      traffic_pattern: 'bursty_pareto',
      load_balancer: 'power_of_two_choices',
      auto_scaler: 'queue_slo',
      base_rps: 50,
      peak_rps: 380,
      manual_rps_override: null,
    },
  },
  {
    label: 'Diurnal Green Wave',
    patch: {
      traffic_pattern: 'diurnal_wave',
      load_balancer: 'least_response_time',
      auto_scaler: 'predictive_forecast',
      base_rps: 45,
      peak_rps: 240,
      manual_rps_override: null,
    },
  },
];

export default function App() {
  const [tab, setTab] = useState('home');
  const [snapshot, setSnapshot] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [toast, setToast] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const wsRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const fetchInitialState = useCallback(async () => {
    try {
      const res = await fetch('/api/simulation/state');
      if (res.ok) {
        const data = await res.json();
        setSnapshot(data);
      }
    } catch {
      // Backend may be starting
    }
  }, []);

  useEffect(() => {
    fetchInitialState();
    let reconnectTimer;
    let closedByUser = false;

    const connectWs = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/simulation`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type !== 'pong' && data.current_metrics) {
            setSnapshot(data);
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUser) {
          reconnectTimer = setTimeout(connectWs, 1500);
        }
      };
      ws.onerror = () => ws.close();
    };

    connectWs();
    return () => {
      closedByUser = true;
      clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [fetchInitialState]);

  const postAction = async (url, options = {}) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...options,
      });
      if (res.ok) {
        const data = await res.json();
        if (data.snapshot) setSnapshot(data.snapshot);
        else if (data.current_metrics) setSnapshot(data);
        return data;
      }
    } catch {
      showToast('Backend unreachable — start FastAPI server');
    }
    return null;
  };

  const handleToggleRun = async () => {
    if (!snapshot) return;
    if (!snapshot.running) {
      await postAction('/api/simulation/start');
    } else {
      await postAction('/api/simulation/pause');
    }
  };

  const handleStep = async () => {
    await postAction('/api/simulation/step');
  };

  const handleReset = async (customConfig = null) => {
    await postAction('/api/simulation/reset', {
      body: customConfig ? JSON.stringify(customConfig) : undefined,
    });
    showToast('Cluster reset & re-seeded');
  };

  const handleUpdateConfig = async (newConfig) => {
    setSnapshot((prev) => (prev ? { ...prev, config: newConfig } : prev));
    try {
      const res = await fetch('/api/simulation/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshot(data);
      }
    } catch {
      showToast('Failed to update config');
    }
  };

  const handleLaunchPreset = async (presetPatch, label = null) => {
    setTab('live');
    if (snapshot?.config) {
      const merged = { ...snapshot.config, ...presetPatch };
      await postAction('/api/simulation/reset', { body: JSON.stringify(merged) });
      await postAction('/api/simulation/start');
      showToast(label ? `Running: ${label}` : `Launched ${presetPatch.traffic_pattern?.replace('_', ' ')} preset`);
    }
  };

  const handleChaos = async (payload) => {
    if (payload.action === 'inject_spike' && (!snapshot?.running || snapshot?.paused)) {
      await postAction('/api/simulation/start');
    }
    const res = await postAction('/api/simulation/chaos', {
      body: JSON.stringify(payload),
    });
    if (res?.message) showToast(res.message);
  };

  const handleAddNode = async (tier) => {
    const res = await postAction('/api/simulation/node/add', {
      body: JSON.stringify({ tier }),
    });
    if (res?.message) showToast(res.message);
  };

  const handleNodeAction = async (nodeId, action) => {
    const res = await postAction('/api/simulation/node/action', {
      body: JSON.stringify({ node_id: nodeId, action }),
    });
    if (res?.message) showToast(res.message);
  };

  const handleClusterOp = async (payload) => {
    if (payload.action === 'send_burst' && (!snapshot?.running || snapshot?.paused)) {
      await postAction('/api/simulation/start');
    }
    const res = await postAction('/api/simulation/cluster/op', {
      body: JSON.stringify(payload),
    });
    if (res?.message) showToast(res.message);
  };

  const handleBookmarkRun = () => {
    if (!snapshot) return;
    const item = {
      lb: snapshot.config.load_balancer.replace(/_/g, ' '),
      scaler: snapshot.config.auto_scaler.replace(/_/g, ' '),
      pattern: snapshot.config.traffic_pattern.replace(/_/g, ' '),
      tick: snapshot.current_metrics.tick,
      nodes: snapshot.current_metrics.active_nodes,
      sla: snapshot.summary.overall_sla_pct.toFixed(1),
      p95: snapshot.current_metrics.p95_latency_ms.toFixed(0),
      cost1k: snapshot.summary.cost_per_1k_requests.toFixed(4),
    };
    setBookmarks((prev) => [item, ...prev.slice(0, 9)]);
    showToast(`Bookmarked run at Tick #${item.tick}`);
  };

  const handleExportJson = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stratascale_tick_${snapshot.current_metrics.tick}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isRunningActive = snapshot?.running && !snapshot?.paused;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#181512]">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-black/[0.06]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 grid grid-cols-3 items-center">
          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-[13px] font-medium">
            {[
              { id: 'home', label: 'Home' },
              { id: 'live', label: 'Simulator' },
              { id: 'benchmark', label: 'Benchmark' },
              { id: 'docs', label: 'Architecture' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`transition-colors cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'text-[#181512] font-semibold underline decoration-[#FF5400] decoration-2 underline-offset-8'
                    : 'text-[#5C5854] hover:text-[#181512]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setTab('home')}
              className="flex items-center gap-2 cursor-pointer"
              title="StrataScale Home"
            >
              <BrandMonogram />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 sm:gap-3">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border ${
                wsConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <Radio className={`w-2.5 h-2.5 ${wsConnected ? 'animate-pulse' : ''}`} />
              {wsConnected ? 'WS LIVE' : 'OFFLINE'}
            </span>

            {tab === 'live' ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleRun}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    isRunningActive
                      ? 'bg-[#FF5400] text-white'
                      : 'bg-[#181512] hover:bg-[#FF5400] text-white'
                  }`}
                >
                  {isRunningActive ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {snapshot?.paused ? 'Resume' : 'Start'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStep}
                  title="Step 1 Tick"
                  className="p-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#181512] cursor-pointer"
                >
                  <StepForward className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleReset(null)}
                  title="Reset Cluster"
                  className="p-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#181512] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <a
                  href="/api/export/csv"
                  download="stratascale_telemetry.csv"
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[11px] font-mono text-[#181512]"
                  title="Download CSV"
                >
                  <Download className="w-3 h-3" />
                  CSV
                </a>

                <button
                  type="button"
                  onClick={handleExportJson}
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[11px] font-mono text-[#181512] cursor-pointer"
                  title="Download JSON"
                >
                  JSON
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-xs sm:text-[13px] font-medium">
                <button
                  type="button"
                  onClick={() => setTab('benchmark')}
                  className="hidden sm:inline text-[#5C5854] hover:text-[#181512] cursor-pointer"
                >
                  Run Benchmark
                </button>
                <button
                  type="button"
                  onClick={() => setTab('live')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#181512] hover:bg-[#FF5400] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Launch Sim <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-[#181512] text-white text-xs font-mono shadow-xl">
          {toast}
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8">
        {tab === 'home' ? (
          <LandingPage onNavigate={setTab} onLaunchPreset={handleLaunchPreset} />
        ) : tab === 'benchmark' ? (
          <BenchmarkLab />
        ) : tab === 'docs' ? (
          <ArchitectureGuide onLaunchLive={() => setTab('live')} />
        ) : !snapshot ? (
          <div className="my-10 rounded-[28px] bg-[#F4F4F5] p-16 text-center text-[#5C5854] text-sm">
            Connecting to StrataScale simulation engine on{' '}
            <code className="text-[#181512] font-semibold">/ws/simulation</code>...
          </div>
        ) : (
          <div className="py-5 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF5400] font-semibold">
                  Real-Time Multi-AZ Simulation
                </span>
                <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.025em] text-[#181512]">
                  Live Cloud Elasticity Cockpit
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {LIVE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => handleLaunchPreset(p.patch, p.label)}
                    className="px-3 py-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#181512] hover:text-white text-[11px] font-medium text-[#181512] transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleClusterOp({ action: 'send_burst' })}
                  className="px-3.5 py-1.5 rounded-full bg-[#FF5400] hover:bg-[#181512] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Send Burst Wave
                </button>
              </div>
            </div>

            <KpiStrip
              metrics={snapshot.current_metrics}
              summary={snapshot.summary}
              slaTarget={snapshot.config.sla_latency_ms}
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-3">
                <ControlDeck
                  config={snapshot.config}
                  onUpdateConfig={handleUpdateConfig}
                  onResetWithConfig={handleReset}
                  onChaos={handleChaos}
                  onClusterOp={handleClusterOp}
                  degradedAzs={snapshot.degraded_azs}
                />
              </div>

              <div className="xl:col-span-9 space-y-5">
                <TopologyCanvas
                  nodes={snapshot.nodes}
                  config={snapshot.config}
                  metrics={snapshot.current_metrics}
                  degradedAzs={snapshot.degraded_azs}
                  onKillNode={(nodeId) => handleChaos({ action: 'kill_node', target: nodeId })}
                  onNodeAction={handleNodeAction}
                  onAddNode={handleAddNode}
                  onToggleAz={(az, isDegraded) =>
                    handleChaos({
                      action: isDegraded ? 'recover_az' : 'az_outage',
                      target: az,
                    })
                  }
                />

                <TelemetryCharts
                  history={snapshot.history}
                  slaTarget={snapshot.config.sla_latency_ms}
                />

                <EventLogPanel
                  events={snapshot.recent_events}
                  traces={snapshot.recent_traces}
                  summary={snapshot.summary}
                  bookmarks={bookmarks}
                  onBookmarkRun={handleBookmarkRun}
                  onClearBookmarks={() => setBookmarks([])}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-black/[0.06] bg-[#FAFAFA] mt-12">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C5854]">
          <div className="flex items-center gap-2.5">
            <BrandMonogram />
            <span className="font-semibold text-[#181512]">StrataScale</span>
            <span>· Simulation Framework for Dynamic Load Balancing & Auto-Scaling</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px]">
            <button type="button" onClick={() => setTab('home')} className="hover:text-[#181512] cursor-pointer">
              Overview
            </button>
            <button type="button" onClick={() => setTab('live')} className="hover:text-[#181512] cursor-pointer">
              Live Cockpit
            </button>
            <button type="button" onClick={() => setTab('benchmark')} className="hover:text-[#181512] cursor-pointer">
              Benchmark Lab
            </button>
            <button type="button" onClick={() => setTab('docs')} className="hover:text-[#181512] cursor-pointer">
              Architecture
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
