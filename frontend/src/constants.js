export const LOAD_BALANCERS = [
  {
    id: 'adaptive_ai_score',
    label: 'Adaptive AI Multi-Score',
    short: 'Adaptive AI',
    desc: 'Minimizes composite cost across CPU, queue depth, EWMA latency, AZ penalty & saturation barrier.',
    badge: 'Optimal',
  },
  {
    id: 'power_of_two_choices',
    label: 'Power of Two Choices (P2C)',
    short: 'P2C',
    desc: 'Samples 2 random healthy nodes and routes to the lighter one (NGINX/Envoy O(1) standard).',
    badge: 'Fast O(1)',
  },
  {
    id: 'least_response_time',
    label: 'Least Response Time',
    short: 'Least Latency',
    desc: 'Routes to the node with lowest EWMA response latency + active queue wait penalty.',
    badge: 'SLA-Focused',
  },
  {
    id: 'least_connections',
    label: 'Least Connections',
    short: 'Least Conn',
    desc: 'Normalizes active + queued requests by each node’s concurrency capacity.',
    badge: 'Balanced',
  },
  {
    id: 'weighted_round_robin',
    label: 'Weighted Round Robin',
    short: 'Weighted RR',
    desc: 'Cycles across nodes proportionally weighted by vCPU hardware tier.',
    badge: 'Tier-Aware',
  },
  {
    id: 'round_robin',
    label: 'Round Robin (Baseline)',
    short: 'Round Robin',
    desc: 'Uniform cyclic dispatch ignoring current node utilization or latency degradation.',
    badge: 'Classic',
  },
];

export const AUTO_SCALERS = [
  {
    id: 'hybrid_cost_aware',
    label: 'Hybrid Predictive + Cost-Aware',
    short: 'Hybrid AI',
    desc: 'Combines Holt trend pre-warming, emergency SLA surge guard, and idle node consolidation.',
  },
  {
    id: 'predictive_forecast',
    label: 'Predictive Holt-Winters Forecast',
    short: 'Predictive',
    desc: 'Pre-provisions nodes ahead of forecasted RPS spikes to absorb VM cold-start latency.',
  },
  {
    id: 'queue_slo',
    label: 'Queue Depth & p95 SLO Guard',
    short: 'Queue SLO',
    desc: 'Scales directly off p95 latency vs SLA target & Little’s Law queue buildup.',
  },
  {
    id: 'reactive_threshold',
    label: 'Reactive CPU Threshold',
    short: 'Reactive',
    desc: 'Classic AWS target-tracking policy with upper/lower CPU thresholds and cooldown.',
  },
  {
    id: 'none',
    label: 'Static Fixed Fleet (No Scaling)',
    short: 'Static',
    desc: 'Disables elasticity — baseline to observe SLA collapse under traffic spikes.',
  },
];

export const TRAFFIC_PATTERNS = [
  { id: 'diurnal_wave', label: 'Diurnal Day/Night Wave', desc: 'Smooth 24h-like sinusoidal load cycle' },
  { id: 'flash_crowd', label: 'Viral Flash Crowd', desc: 'Sudden 5x surge followed by exponential decay' },
  { id: 'bursty_pareto', label: 'Bursty Heavy-Tail (Pareto)', desc: 'Stochastic unpredictable micro-bursts' },
  { id: 'step_ramp', label: 'Step Staircase Stress', desc: 'Controlled multi-stage capacity ramp' },
  { id: 'steady', label: 'Steady Baseline', desc: 'Constant arrival rate with Gaussian jitter' },
];

export const TIER_OPTIONS = [
  { id: 'micro-t3', label: 'micro-t3 (2 vCPU / 4GB)', cost: '$0.042/h' },
  { id: 'compute-c6i', label: 'compute-c6i (4 vCPU / 8GB)', cost: '$0.136/h' },
  { id: 'memory-r6i', label: 'memory-r6i (4 vCPU / 32GB)', cost: '$0.212/h' },
  { id: 'turbo-c7g', label: 'turbo-c7g (8 vCPU / 16GB)', cost: '$0.272/h' },
];

export const WORKLOAD_PROFILE_MODES = [
  { id: 'balanced', label: 'Balanced SaaS', desc: '58% API · 22% DB · 12% ML · 8% ETL' },
  { id: 'api_heavy', label: 'API Gateway', desc: '82% lightweight REST requests' },
  { id: 'ml_surge', label: 'AI / ML Surge', desc: '60% heavy ML inference & batch jobs' },
  { id: 'db_heavy', label: 'DB Intensive', desc: '62% database transactional queries' },
];

export const STATE_STYLES = {
  healthy: {
    dot: 'bg-emerald-500',
    border: 'border-emerald-200 hover:border-emerald-400 bg-white',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'from-emerald-500 to-teal-400',
    arc: '#059669',
  },
  overloaded: {
    dot: 'bg-[#FF5400] animate-pulse',
    border: 'border-orange-300 hover:border-[#FF5400] bg-[#FFF8F4]',
    badge: 'bg-orange-50 text-[#FF5400] border-orange-200',
    bar: 'from-amber-500 to-[#FF5400]',
    arc: '#FF5400',
  },
  provisioning: {
    dot: 'bg-blue-500 animate-ping',
    border: 'border-blue-300 border-dashed bg-[#F4F8FF]',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    bar: 'from-blue-500 to-indigo-400',
    arc: '#2563EB',
  },
  draining: {
    dot: 'bg-slate-400',
    border: 'border-slate-200 bg-slate-50 opacity-80',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    bar: 'from-slate-400 to-slate-300',
    arc: '#64748B',
  },
  cordoned: {
    dot: 'bg-amber-500',
    border: 'border-amber-300 border-dashed bg-amber-50/40',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'from-amber-400 to-amber-300',
    arc: '#D97706',
  },
  failed: {
    dot: 'bg-rose-600',
    border: 'border-rose-300 bg-rose-50/70',
    badge: 'bg-rose-100 text-rose-700 border-rose-300',
    bar: 'from-rose-600 to-rose-400',
    arc: '#E11D48',
  },
};
