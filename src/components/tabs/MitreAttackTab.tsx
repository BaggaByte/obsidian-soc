import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { MitreTechnique } from '../../types';
import { Target, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

interface MitreAttackTabProps {
  data: MitreTechnique[];
  showToast: (msg: string, icon?: string) => void;
}

export const MitreAttackTab: React.FC<MitreAttackTabProps> = React.memo(({ data, showToast }) => {
  const [selectedTactic, setSelectedTactic] = useState<string>('ALL');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  const tactics = ['ALL', ...Array.from(new Set(data.map((d) => d.tactic)))];
  const filteredData = selectedTactic === 'ALL' ? data : data.filter((d) => d.tactic === selectedTactic);

  return (
    <div className="space-y-4 text-xs">
      {/* Coverage Chart */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-blue-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              MITRE ATT&CK Matrix Coverage
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Detected vs Blocked Ratios</span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredData}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} angle={-15} textAnchor="end" height={45} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Bar dataKey="detected" name="Detected" fill="#f97316" radius={[2, 2, 0, 0]} />
              <Bar dataKey="blocked" name="Blocked (IPS)" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Technique Breakdown List */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Technique Playbooks & Prevention Status
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-xs">Filter Tactic:</span>
            <select
              value={selectedTactic}
              onChange={(e) => setSelectedTactic(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-blue-500"
            >
              {tactics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          {filteredData.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            const successRate = ((item.blocked / Math.max(item.detected, 1)) * 100).toFixed(1);
            return (
              <div
                key={item.technique}
                className="rounded-lg border border-slate-800 bg-[#0b0f19] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-sky-400 bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded text-[11px]">
                      {item.technique}
                    </span>
                    <span className="font-medium text-slate-200 text-xs">{item.name}</span>
                    <span className="text-[11px] text-slate-400 border-l border-slate-800 pl-2">
                      {item.tactic}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-300 font-mono">
                      {item.blocked}/{item.detected} Blocked ({successRate}%)
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-3 border-t border-slate-800 bg-slate-900/60 space-y-2 text-slate-300 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <div className="text-slate-500">Tactic</div>
                        <div className="text-white font-sans">{item.tactic}</div>
                      </div>
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <div className="text-slate-500">Total Detections</div>
                        <div className="text-orange-400 font-semibold">{item.detected}</div>
                      </div>
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <div className="text-slate-500">IPS Interceptions</div>
                        <div className="text-emerald-400 font-semibold">{item.blocked}</div>
                      </div>
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <div className="text-slate-500">Mitigation Rate</div>
                        <div className="text-sky-400 font-semibold">{successRate}%</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
