import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { MitreTechnique } from '../../types';
import { Target, ChevronDown, ChevronUp, ShieldCheck, ExternalLink } from 'lucide-react';

interface MitreAttackTabProps {
  data: MitreTechnique[];
  showToast: (msg: string, icon?: string) => void;
}

export const MitreAttackTab: React.FC<MitreAttackTabProps> = React.memo( ({ data, showToast }) => {
  const [selectedTactic, setSelectedTactic] = useState<string>('ALL');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  const tactics = ['ALL', ...Array.from(new Set(data.map((d) => d.tactic)))];

  const filteredData = selectedTactic === 'ALL' ? data : data.filter((d) => d.tactic === selectedTactic);

  return (
    <div className="space-y-6">
      {/* Coverage Chart */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Target className="h-4 w-4" /> MITRE ATT&CK Technique Coverage
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">Detected vs Blocked</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredData}>
              <XAxis dataKey="name" stroke="#00ff9daa" fontSize={10} angle={-20} textAnchor="end" height={60} />
              <YAxis stroke="#00ff9daa" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="detected" name="Detected" fill="#ff4757" />
              <Bar dataKey="blocked" name="Blocked" fill="#00ff9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Technique Details List */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#00ff9d22] pb-2">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Technique Details & Playbooks
          </h3>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-[#00ff9daa]">Filter by Tactic:</span>
            <select
              value={selectedTactic}
              onChange={(e) => setSelectedTactic(e.target.value)}
              className="bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 focus:outline-none focus:border-[#00ff9d]"
            >
              {tactics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2 font-mono text-xs">
          {filteredData.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            const successRate = ((item.blocked / Math.max(item.detected, 1)) * 100).toFixed(1);
            return (
              <div
                key={item.technique}
                className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 overflow-hidden transition-all"
              >
                <button type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="w-full p-3 flex items-center justify-between text-left hover:bg-[#1a2332] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#00ff9d] border border-[#00ff9d44] px-1.5 py-0.5 rounded text-[10px]">
                      {item.technique}
                    </span>
                    <span className="font-bold text-white">{item.name}</span>
                    <span className="text-[10px] text-[#00ff9daa] border-l border-[#00ff9d22] pl-2">
                      {item.tactic}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[#00ff9d]">
                      {item.blocked} / {item.detected} Blocked ({successRate}%)
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-[#00ff9d]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#00ff9daa]" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-3 border-t border-[#00ff9d22] bg-[#0d141f] space-y-2 text-[#00ff9daa]">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div>
                        <span className="block text-[#00ff9d]">Tactic:</span> {item.tactic}
                      </div>
                      <div>
                        <span className="block text-[#00ff9d]">Detected:</span> {item.detected} events
                      </div>
                      <div>
                        <span className="block text-[#00ff9d]">Blocked:</span> {item.blocked} events
                      </div>
                      <div>
                        <span className="block text-[#00ff9d]">Success Rate:</span> {successRate}%
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#00ff9d22] flex flex-wrap items-center gap-3">
                      <button type="button"
                        onClick={() => showToast(`Opened Playbook for ${item.technique}`, '📘')}
                        className="text-[#00ff9d] hover:underline text-[11px] flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" /> View Incident Playbook
                      </button>
                      <button type="button"
                        onClick={() => showToast(`Detection rule for ${item.technique} updated.`, '⚙️')}
                        className="text-[#00ff9d] hover:underline text-[11px] flex items-center gap-1"
                      >
                        <ShieldCheck className="h-3 w-3" /> Update Detection Rule
                      </button>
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
