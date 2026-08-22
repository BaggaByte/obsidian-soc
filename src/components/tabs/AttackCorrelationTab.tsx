import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Alert } from '../../types';
import { GitCommit, Search, Shield, X, ExternalLink } from 'lucide-react';

interface AttackCorrelationTabProps {
  alerts: Alert[];
  showToast: (msg: string, icon?: string) => void;
}

export const AttackCorrelationTab: React.FC<AttackCorrelationTabProps> = React.memo( ({ alerts, showToast }) => {
  const [investigatingIp, setInvestigatingIp] = useState<string | null>(null);

  // Group alerts by event type
  const eventTypeCounts: Record<string, number> = {};
  alerts.forEach((a) => {
    eventTypeCounts[a.eventType] = (eventTypeCounts[a.eventType] || 0) + 1;
  });

  const COLORS = ['#ff4757', '#ffa502', '#1e90ff', '#00ff9d', '#fd79a8', '#a29bfe'];
  const chartData = Object.entries(eventTypeCounts).map(([name, value], i) => ({
    name,
    value,
    color: COLORS[i % COLORS.length]
  }));

  const activeModalAlert = alerts.find((a) => a.sourceIp === investigatingIp);

  return (
    <div className="space-y-6">
      {/* Sunburst / Correlation Chart */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <GitCommit className="h-4 w-4" /> 🔗 Attack Pattern Correlation Engine
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">Cross-Vector Analysis</span>
        </div>

        <div className="h-64 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                outerRadius={85}
                dataKey="value"
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive Alert Drill-Down Table */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Search className="h-4 w-4" /> 🔍 Alert Details (Click to Investigate)
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">Total Tracked: {alerts.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#00ff9d44] bg-[#1a2332] text-[#00ff9d]">
                <th className="p-2">TIME</th>
                <th className="p-2">SEV</th>
                <th className="p-2">EVENT TYPE</th>
                <th className="p-2">SOURCE IP</th>
                <th className="p-2">DEST IP</th>
                <th className="p-2">CONFIDENCE</th>
                <th className="p-2">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00ff9d22]">
              {alerts.map((a) => (
                <tr
                  key={a.id}
                  className={`hover:bg-[#1a2332]/80 transition-colors ${
                    a.severity === 'CRITICAL' ? 'bg-[#2a0a0a]/60 text-[#ff4757] font-semibold' :
                    a.severity === 'HIGH' ? 'bg-[#1a1505]/60 text-[#ffa502]' : 'text-[#00ff9d]'
                  }`}
                >
                  <td className="p-2 whitespace-nowrap">{a.timestamp}</td>
                  <td className="p-2 font-bold">{a.severity}</td>
                  <td className="p-2">{a.eventType}</td>
                  <td className="p-2">{a.sourceIp}</td>
                  <td className="p-2">{a.destIp}</td>
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-[#0a0e17] rounded overflow-hidden border border-[#00ff9d33]">
                        <div
                          className="h-full bg-[#00ff9d]"
                          style={{ width: `${a.confidenceScore}%` }}
                        />
                      </div>
                      <span className="text-[10px]">{a.confidenceScore}%</span>
                    </div>
                  </td>
                  <td className="p-2">
                    <button type="button"
                      onClick={() => setInvestigatingIp(a.sourceIp)}
                      className="px-2 py-0.5 rounded border border-[#00ff9d66] bg-[#1a2332] hover:bg-[#00ff9d] hover:text-[#0a0e17] text-[#00ff9d] transition-all text-[10px] flex items-center gap-1"
                    >
                      <Search className="h-3 w-3" />
                      <span>Investigate</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Investigation Modal */}
      {investigatingIp && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-[#00ff9d] bg-[#0d1117] p-6 text-xs font-mono shadow-[0_0_30px_rgba(0,255,157,0.3)] space-y-4">
            <div className="flex items-center justify-between border-b border-[#00ff9d44] pb-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#00ff9d]">
                <Shield className="h-5 w-5 text-[#00ff9d]" />
                <span>INVESTIGATE HOST: {investigatingIp}</span>
              </div>
              <button type="button"
                onClick={() => setInvestigatingIp(null)}
                className="text-[#00ff9daa] hover:text-[#ff4757]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeModalAlert ? (
              <div className="space-y-3">
                <div className="p-3 rounded border border-[#00ff9d33] bg-[#1a2332]/60 space-y-1.5">
                  <p><strong className="text-[#00ff9d]">Incident ID:</strong> {activeModalAlert.id}</p>
                  <p><strong className="text-[#00ff9d]">Severity:</strong> <span className="text-[#ff4757] font-bold">{activeModalAlert.severity}</span></p>
                  <p><strong className="text-[#00ff9d]">Event Classification:</strong> {activeModalAlert.eventType}</p>
                  <p><strong className="text-[#00ff9d]">MITRE ATT&CK:</strong> {activeModalAlert.mitreAttackId}</p>
                  <p><strong className="text-[#00ff9d]">Confidence:</strong> {activeModalAlert.confidenceScore}%</p>
                  <p className="border-t border-[#00ff9d22] pt-1 mt-1 text-[#00ff9daa]">{activeModalAlert.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button type="button"
                    onClick={() => {
                      showToast(`Host ${investigatingIp} added to null-route ACL rules!`, '🛡️');
                      setInvestigatingIp(null);
                    }}
                    className="w-full bg-[#ff4757] text-white py-2 rounded font-bold hover:bg-[#ff4757]/80 transition-all text-center"
                  >
                    🚫 BLOCK HOST IP
                  </button>
                  <button type="button"
                    onClick={() => {
                      showToast(`Host ${investigatingIp} marked as whitelisted.`, '✅');
                      setInvestigatingIp(null);
                    }}
                    className="w-full bg-[#1a2332] border border-[#00ff9d66] text-[#00ff9d] py-2 rounded font-bold hover:border-[#00ff9d] transition-all text-center"
                  >
                    ✅ MARK SAFE
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[#00ff9daa]">No active telemetry records found for IP.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
