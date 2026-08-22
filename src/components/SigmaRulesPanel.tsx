import React, { useState, useEffect } from 'react';
import { SigmaRule } from '../types';
import { Code, Play, Plus, Trash2, CheckCircle2, ShieldAlert, FileText, Sliders, ToggleLeft, ToggleRight, AlertCircle, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface SigmaRulesPanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const SigmaRulesPanel: React.FC<SigmaRulesPanelProps> = ({ showToast }) => {
  const [rules, setRules] = useState<SigmaRule[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Editor State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<'critical' | 'high' | 'medium' | 'low'>('high');
  const [logsource, setLogsource] = useState('suricata.http');
  const [yamlContent, setYamlContent] = useState<string>(`title: Suspicious Web Shell Upload
id: rule-custom-${Math.floor(Math.random() * 1000)}
status: experimental
description: Detects HTTP POST requests containing web shell extensions (.php, .phtml, .jsp)
logsource:
  category: webserver
  product: suricata
detection:
  selection:
    uri|contains:
      - ".php"
      - ".phtml"
      - ".jsp"
  condition: selection
level: high
falsepositives:
  - Legitimate cms file uploads by administrators`);

  // Test Results Box State
  const [testResult, setTestResult] = useState<any | null>(null);
  const [isTesting, setIsTesting] = useState<boolean>(false);

  const fetchRules = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch('/api/sigma-rules');
      if (res.ok) setRules(await res.json());
    } catch (e) {
      console.error('Failed to fetch Sigma rules:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !yamlContent) {
      showToast('Title and YAML Content required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/sigma-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          level,
          logsource,
          yamlContent,
          author: 'SOC Analyst'
        })
      });

      if (res.ok) {
        showToast('Sigma detection rule compiled & deployed!', '🛡️');
        setTitle('');
        setDescription('');
        fetchRules();
      }
    } catch (e) {
      showToast('Error deploying Sigma rule', '❌');
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await apiFetch(`/api/sigma-rules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Sigma rule deleted.', '🗑️');
        fetchRules();
      }
    } catch (e) {
      showToast('Error deleting rule', '❌');
    }
  };

  const handleTestRule = async () => {
    setIsTesting(true);
    try {
      const res = await apiFetch('/api/sigma-rules/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yamlContent })
      });
      if (res.ok) {
        const data = await res.json();
        setTestResult(data);
        showToast(`Rule evaluation: ${data.matches} matches found.`, '🧪');
      }
    } catch (e) {
      showToast('Error testing rule execution', '❌');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-200">Sigma Rule Engine & Custom Detection Rules</h2>
        <p className="text-slate-400 text-xs">Write, test, and hot-compile vendor-agnostic Sigma detection rules</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Editor */}
        <form onSubmit={handleCreateRule} className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Author Sigma Rule (YAML)</div>
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Rule Title</label>
            <input
              type="text"
              placeholder="e.g. CobaltStrike Beacon HTTP User-Agent"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-400 text-[11px] mb-1">Severity Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 text-[11px] mb-1">Log Source</label>
              <input
                type="text"
                value={logsource}
                onChange={(e) => setLogsource(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Sigma Definition (YAML)</label>
            <textarea
              rows={8}
              value={yamlContent}
              onChange={(e) => setYamlContent(e.target.value)}
              className="w-full bg-[#0b0f19] border border-slate-700 rounded p-2.5 font-mono text-slate-200 text-[11px] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={handleTestRule}
              disabled={isTesting}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium transition-colors"
            >
              <Play className="h-3.5 w-3.5 inline mr-1 text-emerald-400" /> Test Against Sample Logs
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
            >
              <Plus className="h-3.5 w-3.5 inline mr-1" /> Deploy Detection
            </button>
          </div>
        </form>

        {/* Deployed Rules & Test Output */}
        <div className="space-y-3">
          {testResult && (
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                <span>Rule Compilation & Test Results</span>
                <span className="text-emerald-400 font-mono">{testResult.matches} Matches</span>
              </div>
              <p className="text-[11px] text-slate-400">{testResult.details || 'Rule syntax valid. Evaluated against recent 100 log samples.'}</p>
            </div>
          )}

          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-300">Active Sigma Detections ({rules.length})</div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {rules.length === 0 ? (
                <div className="p-4 text-center text-slate-500">No custom Sigma rules deployed.</div>
              ) : (
                rules.map((r) => (
                  <div key={r.id} className="p-3 rounded border border-slate-800 bg-[#0b0f19] flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-200">{r.title}</div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Severity: <span className="text-sky-400 uppercase">{r.level}</span> • Source: {r.logsource}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(r.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
