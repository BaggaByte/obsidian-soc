import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Alert } from '../../types';
import { GitCommit, Search, Shield, X, ExternalLink, ShieldAlert } from 'lucide-react';

interface AttackCorrelationTabProps {
  alerts: Alert[];
  showToast: (msg: string, icon?: string) => void;
}

export const AttackCorrelationTab: React.FC<AttackCorrelationTabProps> = React.memo(({ alerts, showToast }) => {
  const [investigatingIp, setInvestigatingIp] = useState<string | null>(null);

  const eventTypeCounts: Record<string, number> = {};
  alerts.forEach((a) => {
    eventTypeCounts[a.eventType] = (eventTypeCounts[a.eventType] || 0) + 1;
  });

  const COLORS = ['#ef4444', '#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#06b6d4'];
  const chartData = Object.entries(eventTypeCounts).map(([name, value], i) => ({
    name,
    value,
    color: COLORS[i % COLORS.length]
  }));

  const activeModalAlert = alerts.find((a) => a.sourceIp === investigatingIp);

  return (
    <div className="space-y-4 text-xs">
      {/* Correlation Chart */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2">
            <GitCommit className="h-4 w-4 text-blue-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Multi-Vector Attack Correlation Engine
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Cross-Signature Pattern Clustering</span>
        </div>

        <div className="h-60 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Correlated Incidents Table */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Correlated IP Incidents
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Tracked: {alerts.length}</span>
        </div>

        <div className="overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                <th className="p-2.5">Time</th>
                <th className="p-2.5">Severity</th>
                <th className="p-2.5">Signature</th>
                <th className="p-2.5">Source IP</th>
                <th className="p-2.5">Destination</th>
                <th className="p-2.5">Confidence</th>
                <th className="p-2.5 text-right">Investigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {alerts.map((a) => (
                <tr
                  key={a.id}
                  className="hover:bg-slate-800/50 transition-colors"
                >
                  <td className="p-2.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(a.timestamp).toLocaleTimeString([], { hour12: false })}
                  </td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      a.severity === 'CRITICAL' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' :
                      a.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/30' :
                      a.severity === 'MEDIUM' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                      'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                    }`}>
                      {a.severity}
                    </span>
                  </td>
                  <td className="p-2.5 text-slate-200 font-medium">{a.eventType}</td>
                  <td className="p-2.5 font-mono text-[11px] text-sky-400">{a.sourceIp}</td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-400">{a.destIp}</td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-300">{a.confidenceScore}%</td>
                  <td className="p-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setInvestigatingIp(a.sourceIp)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium"
                    >
                      Investigate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Investigation Modal */}
      {investigatingIp && activeModalAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-lg border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-rose-400" />
                <h3 className="text-base font-semibold text-white">Host Investigation: {investigatingIp}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvestigatingIp(null)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-1.5">
                <div>Host IP: <span className="text-sky-400 font-bold">{investigatingIp}</span></div>
                <div>Country: <span className="text-white">{activeModalAlert.countryCode || 'DE'}</span></div>
                <div>Risk Classification: <span className="text-rose-400 font-semibold">{activeModalAlert.severity}</span></div>
                <div>Confidence: <span className="text-emerald-400">{activeModalAlert.confidenceScore}%</span></div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInvestigatingIp(null)}
                  className="px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-sans text-xs font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
