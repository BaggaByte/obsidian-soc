import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { ScanResult } from '../types';
import { Target, Download, ArrowLeft, ShieldAlert, ShieldCheck } from 'lucide-react';

interface ScanResultsPageProps {
  scanResult: ScanResult | null;
  onReturnToDashboard: () => void;
  showToast: (msg: string, icon?: string) => void;
}

export const ScanResultsPage = ({
  scanResult,
  onReturnToDashboard,
  showToast
}: ScanResultsPageProps) => {
  if (!scanResult) {
    return (
      <div className="p-6 text-xs space-y-4 max-w-5xl mx-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-400" />
            <h1 className="text-base font-semibold text-white">Reconnaissance & Port Analysis</h1>
          </div>
        </div>
        <div className="rounded-lg border border-amber-800/60 bg-amber-950/20 p-6 text-amber-300 space-y-3">
          <h2 className="text-sm font-semibold uppercase">No Active Host Scan in Memory</h2>
          <p className="text-slate-300 text-xs">
            Return to the Security Operations center and trigger a targeted reconnaissance probe from the sidebar panel.
          </p>
          <button
            type="button"
            onClick={onReturnToDashboard}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Return to Security Operations
          </button>
        </div>
      </div>
    );
  }

  const riskCounts: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  scanResult.openPorts.forEach((p: any) => {
    riskCounts[p.riskLevel] = (riskCounts[p.riskLevel] || 0) + 1;
  });

  const pieData = Object.entries(riskCounts)
    .filter(([_, value]) => value > 0)
    .map(([name, value]) => ({
      name,
      value,
      color:
        name === 'CRITICAL' ? '#ef4444' :
        name === 'HIGH' ? '#f97316' :
        name === 'MEDIUM' ? '#f59e0b' : '#38bdf8'
    }));

  const handleExportCsv = () => {
    const headers = 'PORT,SERVICE,STATUS,RISK_LEVEL\n';
    const rows = scanResult.openPorts
      .map((p: any) => `${p.port},"${p.service}",${p.status},${p.riskLevel}`)
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan_report_${scanResult.targetIp.replace(/[^a-zA-Z0-9]/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported scan_report.csv successfully!', '💾');
  };

  return (
    <div className="p-6 text-xs space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-400" />
            <h1 className="text-base font-semibold text-white">Reconnaissance & Service Exposure Report</h1>
          </div>
          <p className="text-slate-400 text-xs mt-0.5">
            Target Host: <strong className="text-slate-200 font-mono">{scanResult.targetIp}</strong> • Profile: <span className="text-sky-400">{scanResult.profile}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-blue-400" /> Export CSV
          </button>
          <button
            type="button"
            onClick={onReturnToDashboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Dashboard
          </button>
        </div>
      </div>

      {/* Main Analysis Card */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h2 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
            Port Enumeration ({scanResult.openPorts.length} Open Endpoints Detected)
          </h2>
          <span className="text-[11px] text-slate-400 font-mono">Scan Completed</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Table */}
          <div className="lg:col-span-2 overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  <th className="p-2.5">Port</th>
                  <th className="p-2.5">Service / Banner</th>
                  <th className="p-2.5">State</th>
                  <th className="p-2.5">Risk Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {scanResult.openPorts.map((p: any) => (
                  <tr key={p.port} className="hover:bg-slate-800/50 transition-colors">
                    <td className="p-2.5 font-mono text-sky-400 font-semibold">{p.port}</td>
                    <td className="p-2.5 text-slate-200 font-medium">{p.service}</td>
                    <td className="p-2.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        p.riskLevel === 'CRITICAL' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' :
                        p.riskLevel === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/30' :
                        p.riskLevel === 'MEDIUM' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                        'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                      }`}>
                        {p.riskLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Risk Pie Chart */}
          <div className="rounded border border-slate-800 bg-[#0b0f19] p-4 flex flex-col items-center justify-center">
            <h3 className="text-xs font-semibold text-slate-300 mb-2">Exposure Risk Distribution</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
