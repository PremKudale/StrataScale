import React from 'react';
import {
  Activity,
  Clock,
  ShieldCheck,
  Server,
  DollarSign,
  Zap,
} from 'lucide-react';

export default function KpiStrip({ metrics, summary, slaTarget }) {
  if (!metrics || !summary) return null;

  const slaGood = metrics.sla_compliance_pct >= 97;
  const latGood = metrics.p95_latency_ms <= slaTarget;

  const cards = [
    {
      label: 'Incoming & Forecast',
      value: `${metrics.incoming_rps.toFixed(0)}`,
      unit: 'req/s',
      sub: `Pred ${metrics.predicted_rps.toFixed(0)} · Drop ${metrics.dropped_rps.toFixed(1)}/s`,
      icon: Activity,
      bg: metrics.dropped_rps > 0 ? 'bg-[#FF5400] text-white' : 'bg-[#E3EEFF] text-[#181512]',
      subCls: metrics.dropped_rps > 0 ? 'text-white/85' : 'text-[#5C5854]',
      iconCls: metrics.dropped_rps > 0 ? 'text-white' : 'text-[#181512]',
    },
    {
      label: 'p95 Tail Latency',
      value: `${metrics.p95_latency_ms.toFixed(0)}`,
      unit: 'ms',
      sub: `Avg ${metrics.avg_latency_ms.toFixed(0)}ms · SLA <= ${slaTarget}ms`,
      icon: Clock,
      bg: latGood ? 'bg-[#F4F4F5] text-[#181512]' : 'bg-[#FDE9DF] text-[#181512]',
      subCls: latGood ? 'text-[#5C5854]' : 'text-[#C2410C]',
      iconCls: latGood ? 'text-[#181512]' : 'text-[#FF5400]',
    },
    {
      label: 'SLA Compliance',
      value: `${summary.overall_sla_pct.toFixed(1)}`,
      unit: '%',
      sub: `Tick ${metrics.sla_compliance_pct.toFixed(1)}% · ${summary.total_sla_violations} viol`,
      icon: ShieldCheck,
      bg: slaGood ? 'bg-[#FEF7D6] text-[#181512]' : 'bg-[#FDE9DF] text-[#181512]',
      subCls: 'text-[#5C5854]',
      iconCls: slaGood ? 'text-emerald-700' : 'text-[#FF5400]',
    },
    {
      label: 'Elastic Fleet',
      value: `${metrics.active_nodes}`,
      unit: 'nodes',
      sub: `Boot ${metrics.provisioning_nodes} · Drain ${metrics.draining_nodes} · Fail ${metrics.failed_nodes}`,
      icon: Server,
      bg: 'bg-[#F7EBF1] text-[#181512]',
      subCls: 'text-[#5C5854]',
      iconCls: 'text-[#181512]',
    },
    {
      label: 'Cloud Burn Rate',
      value: `$${metrics.hourly_cost_rate.toFixed(2)}`,
      unit: '/hr',
      sub: `Total $${summary.cumulative_cost_usd.toFixed(4)} · $${summary.cost_per_1k_requests.toFixed(4)}/1k`,
      icon: DollarSign,
      bg: 'bg-[#F4F4F5] text-[#181512]',
      subCls: 'text-[#5C5854]',
      iconCls: 'text-[#181512]',
    },
    {
      label: 'Cluster Load & Power',
      value: `${metrics.avg_cpu_util.toFixed(0)}`,
      unit: '% CPU',
      sub: `${metrics.power_kw.toFixed(2)} kW · Queue ${metrics.total_queue_depth}`,
      icon: Zap,
      bg: metrics.avg_cpu_util > 82 ? 'bg-[#FDE9DF] text-[#181512]' : 'bg-[#E3EEFF] text-[#181512]',
      subCls: 'text-[#5C5854]',
      iconCls: metrics.avg_cpu_util > 82 ? 'text-[#FF5400]' : 'text-[#181512]',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.label} className={`rounded-[24px] ${c.bg} px-4 py-4 transition-all`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`font-medium text-xs ${c.subCls}`}>{c.label}</span>
              <Icon className={`w-3.5 h-3.5 ${c.iconCls}`} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-none font-medium num-display">{c.value}</span>
              <span className={`text-xs font-medium ${c.subCls}`}>{c.unit}</span>
            </div>
            <div className={`text-[11px] truncate mt-1.5 ${c.subCls}`}>{c.sub}</div>
          </div>
        );
      })}
    </div>
  );
}
