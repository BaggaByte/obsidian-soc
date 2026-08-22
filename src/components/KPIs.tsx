import React from 'react';
import { Cpu, HardDrive, AlertTriangle, Network } from 'lucide-react';
import { SystemMetric, Alert } from '../types';

interface KPIsProps {
  latestMetric: SystemMetric | undefined;
  previousMetric: SystemMetric | undefined;
  alerts: Alert[];
}

export const KPIs: React.FC<KPIsProps> = React.memo( ({ latestMetric, previousMetric, alerts }) => {
  if (!latestMetric) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 text-[#00ff9daa] text-xs">
            Awaiting telemetry data...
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 font-mono">
      {/* CPU Card */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 hover:border-[#00ff9d] transition-colors">
        <div className="flex items-center justify-between text-[#00ff9daa] text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="flex items-center gap-1.5"><Cpu className="h-4 w-4 text-[#00ff9d]" /> CPU LOAD</span>
          <span className={`text-[11px] font-mono font-bold ${Number(cpuDelta) > 0 ? 'text-[#ff4757]' : 'text-[#00ff9d]'}`}>
            {Number(cpuDelta) >= 0 ? `+${cpuDelta}%` : `${cpuDelta}%`}
          </span>
        </div>
        <div className="text-2xl font-bold font-mono text-[#00ff9d]">
          {latestMetric.cpu.toFixed(1)}%
        </div>
        <div className="mt-2 h-1.5 w-full bg-[#0a0e17] rounded-full overflow-hidden border border-[#00ff9d22]">
          <div
            className="h-full bg-[#00ff9d] transition-all duration-500"
            style={{ width: `${Math.min(latestMetric.cpu, 100)}%` }}
          />
        </div>
      </div>

      {/* Memory Card */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 hover:border-[#00ff9d] transition-colors">
        <div className="flex items-center justify-between text-[#00ff9daa] text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="flex items-center gap-1.5"><HardDrive className="h-4 w-4 text-[#1e90ff]" /> MEMORY</span>
          <span className={`text-[11px] font-mono font-bold ${Number(ramDelta) > 0 ? 'text-[#ffa502]' : 'text-[#00ff9d]'}`}>
            {Number(ramDelta) >= 0 ? `+${ramDelta}%` : `${ramDelta}%`}
          </span>
        </div>
        <div className="text-2xl font-bold font-mono text-[#1e90ff]">
          {latestMetric.ram.toFixed(1)}%
        </div>
        <div className="mt-2 h-1.5 w-full bg-[#0a0e17] rounded-full overflow-hidden border border-[#1e90ff22]">
          <div
            className="h-full bg-[#1e90ff] transition-all duration-500"
            style={{ width: `${Math.min(latestMetric.ram, 100)}%` }}
          />
        </div>
      </div>

      {/* Alerts Card */}
      <div className={`rounded-lg border p-4 transition-colors ${
        criticalCount > 0 
          ? 'border-[#ff4757] bg-[#2a0a0a]/80 critical-alert' 
          : 'border-[#00ff9d33] bg-[#1a2332]/80 hover:border-[#00ff9d]'
      }`}>
        <div className="flex items-center justify-between text-[#00ff9daa] text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-[#ff4757]" /> ACTIVE ALERTS</span>
          {criticalCount > 0 && (
            <span className="text-[10px] font-bold bg-[#ff4757] text-white px-1.5 py-0.5 rounded font-mono animate-pulse">
              {criticalCount} CRITICAL
            </span>
          )}
        </div>
        <div className={`text-2xl font-bold font-mono ${criticalCount > 0 ? 'text-[#ff4757]' : 'text-[#00ff9d]'}`}>
          {activeAlertsCount}
        </div>
        <div className="mt-2 text-[10px] text-[#00ff9daa] flex justify-between font-mono">
          <span>Total: {alerts.length}</span>
          <span>Unack: {activeAlertsCount}</span>
        </div>
      </div>

      {/* Active Connections Card */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 hover:border-[#00ff9d] transition-colors">
        <div className="flex items-center justify-between text-[#00ff9daa] text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="flex items-center gap-1.5"><Network className="h-4 w-4 text-[#00cec9]" /> ACTIVE CONN</span>
          <span className="text-[11px] font-mono font-bold text-[#00cec9]">
            {connDelta >= 0 ? `+${connDelta}` : connDelta}
          </span>
        </div>
        <div className="text-2xl font-bold font-mono text-[#00cec9]">
          {latestMetric.connections.toLocaleString()}
        </div>
        <div className="mt-2 text-[10px] text-[#00ff9daa] flex justify-between font-mono">
          <span>Net In: {latestMetric.netIn} MB</span>
          <span>Net Out: {latestMetric.netOut} MB</span>
        </div>
      </div>
    </div>
  );
});
