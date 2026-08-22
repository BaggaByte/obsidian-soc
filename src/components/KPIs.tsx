import React from 'react';
import { Cpu, HardDrive, AlertTriangle, Network, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { SystemMetric, Alert } from '../types';

interface KPIsProps {
  latestMetric: SystemMetric | undefined;
  previousMetric: SystemMetric | undefined;
  alerts: Alert[];
}

export const KPIs: React.FC<KPIsProps> = React.memo(({ latestMetric, previousMetric, alerts }) => {
  if (!latestMetric) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-slate-500 text-xs animate-pulse">
            Connecting to telemetry pipeline...
          </div>
        ))}
      </div>
    );
  }

  const cpuDelta = previousMetric ? (latestMetric.cpu - previousMetric.cpu).toFixed(1) : '0.0';
  const ramDelta = previousMetric ? (latestMetric.ram - previousMetric.ram).toFixed(1) : '0.0';
  const connDelta = previousMetric ? latestMetric.connections - previousMetric.connections : 0;

  const activeAlertsCount = alerts.filter((a) => !a.acknowledged).length;
  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL' && !a.acknowledged).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
      {/* CPU Load Metric */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-3.5 hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Cpu className="h-4 w-4 text-blue-400" /> CPU Utilization
          </span>
          <span className={`text-[11px] font-mono font-medium flex items-center gap-0.5 ${Number(cpuDelta) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {Number(cpuDelta) >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(Number(cpuDelta))}%
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold font-mono text-white tracking-tight">
            {latestMetric.cpu.toFixed(1)}%
          </span>
          <span className="text-[11px] text-slate-400 font-mono">16 cores</span>
        </div>
        <div className="mt-2.5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              latestMetric.cpu > 80 ? 'bg-rose-500' : latestMetric.cpu > 60 ? 'bg-amber-500' : 'bg-blue-500'
            }`}
            style={{ width: `${Math.min(latestMetric.cpu, 100)}%` }}
          />
        </div>
      </div>

      {/* Memory Utilization */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-3.5 hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <HardDrive className="h-4 w-4 text-sky-400" /> Memory (RAM)
          </span>
          <span className={`text-[11px] font-mono font-medium flex items-center gap-0.5 ${Number(ramDelta) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {Number(ramDelta) >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(Number(ramDelta))}%
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold font-mono text-white tracking-tight">
            {latestMetric.ram.toFixed(1)}%
          </span>
          <span className="text-[11px] text-slate-400 font-mono">64 GB Total</span>
        </div>
        <div className="mt-2.5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              latestMetric.ram > 85 ? 'bg-rose-500' : 'bg-sky-500'
            }`}
            style={{ width: `${Math.min(latestMetric.ram, 100)}%` }}
          />
        </div>
      </div>

      {/* Unresolved Threat Incidents */}
      <div className={`rounded-lg border p-3.5 transition-colors ${
        criticalCount > 0
          ? 'border-rose-800/80 bg-rose-950/20'
          : 'border-slate-800 bg-[#111827] hover:border-slate-700'
      }`}>
        <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <AlertTriangle className={`h-4 w-4 ${criticalCount > 0 ? 'text-rose-400' : 'text-amber-400'}`} /> Active Incidents
          </span>
          {criticalCount > 0 && (
            <span className="text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40 px-1.5 py-0.2 rounded uppercase">
              {criticalCount} Critical
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className={`text-2xl font-semibold font-mono tracking-tight ${criticalCount > 0 ? 'text-rose-300' : 'text-white'}`}>
            {activeAlertsCount}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">unacknowledged</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex justify-between font-mono">
          <span>Total Stream: {alerts.length}</span>
          <span className="text-emerald-400">{alerts.length - activeAlertsCount} triaged</span>
        </div>
      </div>

      {/* Network Traffic & Sessions */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-3.5 hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Network className="h-4 w-4 text-emerald-400" /> Active Connections
          </span>
          <span className="text-[11px] font-mono font-medium text-slate-400">
            {connDelta >= 0 ? `+${connDelta}` : connDelta} /s
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold font-mono text-white tracking-tight">
            {latestMetric.connections.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">TCP / UDP</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex justify-between font-mono">
          <span>Rx: {latestMetric.netIn} MB/s</span>
          <span>Tx: {latestMetric.netOut} MB/s</span>
        </div>
      </div>
    </div>
  );
});
