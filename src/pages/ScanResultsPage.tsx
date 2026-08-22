import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { ScanResult } from '../types';
import { Target, Download, ArrowLeft, ShieldAlert } from 'lucide-react';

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
      <div className="p-8 font-mono text-xs space-y-6 max-w-5xl mx-auto">
        <h1 className="text-xl font-bold uppercase text-[#00ff9d] border-b-2 border-[#00ff9d33] pb-2 flex items-center gap-2">
          <Target className="h-6 w-6" /> 🎯 RECONNAISSANCE DATA ANALYSIS
        </h1>
        <div className="rounded-lg border border-[#ffa502] bg-[#1a1505] p-6 text-[#ffa502] space-y-3">
          <h2 className="text-sm font-bold uppercase">⚠️ NO ACTIVE SCAN DATA FOUND</h2>
          <p>Return to the Command Center and launch an active port reconnaissance scan from the sidebar panel.</p>
          <button type="button"
            onClick={onReturnToDashboard}
            className="flex items-center gap-2 px-4 py-2 rounded bg-[#1a2332] border border-[#00ff9d66] text-[#00ff9d] hover:border-[#00ff9d] font-bold text-xs"
          >
            <ArrowLeft className="h-4 w-4" /> RETURN TO COMMAND CENTER
          </button>
        </div>
      </div>
    );
  }

  // Calculate risk counts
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
        name === 'CRITICAL' ? '#ff4757' :
        name === 'HIGH' ? '#ffa502' :
        name === 'MEDIUM' ? '#1e90ff' : '#00ff9d'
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
    a.download = 'scan_report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded scan_report.csv successfully!', '💾');
  };

  return (
    <div className="p-6 font-mono text-xs space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#00ff9d33] pb-4">
        <div>
          <h1 className="text-xl font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Target className="h-6 w-6 text-[#00ff9d]" /> 🎯 RECONNAISSANCE DATA ANALYSIS
          </h1>
          <p className="text-[#00ff9daa] text-[11px] mt-1">
            Target Host: <strong className="text-white">{scanResult.targetIp}</strong> | Scan Profile: <strong className="text-[#00ff9d]">{scanResult.profile}</strong>
          </p>
        </div>

        <button type="button"
          onClick={onReturnToDashboard}
          className="flex items-center gap-2 px-4 py-2 rounded bg-[#1a2332] border border-[#00ff9d66] text-[#00ff9d] hover:border-[#00ff9d] font-bold text-xs shadow-[0_0_10px_rgba(0,255,157,0.2)] transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> RETURN TO COMMAND CENTER
        </button>
      </div>

      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md space-y-4">
        <h2 className="text-sm font-bold uppercase text-[#00ff9d] tracking-wider">
          DEEP SCAN REPORT: {scanResult.openPorts.length} PORTS IDENTIFIED
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Identified Ports Table */}
          <div className="lg:col-span-2 overflow-x-auto rounded border border-[#00ff9d22]">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#00ff9d44] bg-[#1a2332] text-[#00ff9d]">
                  <th className="p-2.5">PORT</th>
                  <th className="p-2.5">SERVICE</th>
                  <th className="p-2.5">STATUS</th>
                  <th className="p-2.5">RISK LEVEL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff9d22]">
                {scanResult.openPorts.map((p: any) => (
                  <tr key={p.port} className="hover:bg-[#1a2332]/80 transition-colors">
                    <td className="p-2.5 font-bold text-white">{p.port}</td>
                    <td className="p-2.5 text-[#00ff9d]">{p.service}</td>
                    <td className="p-2.5 text-[#00ff9d] font-bold">{p.status}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        p.riskLevel === 'CRITICAL' ? 'bg-[#ff4757] text-white' :
                        p.riskLevel === 'HIGH' ? 'bg-[#ffa502] text-black' :
                        p.riskLevel === 'MEDIUM' ? 'bg-[#1e90ff] text-white' : 'bg-[#00ff9d22] text-[#00ff9d]'
                      }`}>
                        {p.riskLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Risk Level Distribution Chart */}
          <div className="rounded border border-[#00ff9d22] bg-[#1a2332]/60 p-4 flex flex-col items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] mb-2 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-[#ffa502]" /> PORT RISK DISTRIBUTION
            </h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={65}
                    dataKey="value"
                    label={({ name, value }: any) => `${name}: ${value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <button type="button"
              onClick={handleExportCsv}
              className="w-full mt-3 flex items-center justify-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 py-2 rounded font-bold transition-all"
            >
              <Download className="h-4 w-4" /> EXPORT CSV REPORT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
