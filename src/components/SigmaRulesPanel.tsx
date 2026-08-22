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

  // Test Results Modal / Box State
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
        body: JSON.stringify({ title, description, level, logsource, yamlContent })
      });

      if (res.ok) {
        showToast(`Sigma Rule "${title}" active!`, '⚡');
        setTitle('');
        setDescription('');
        fetchRules();
      }
    } catch (e) {
      showToast('Failed to create Sigma rule', '❌');
    }
  };

  const handleToggleRule = async (id: string) => {
    try {
      const res = await apiFetch('/api/sigma-rules/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        showToast('Rule status updated.', '🔄');
        fetchRules();
      }
    } catch (e) {
      showToast('Error toggling rule status', '❌');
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

  const handleTestRule = async (ruleId?: string, ruleYaml?: string) => {
    setIsTesting(true);
    try {
      const res = await apiFetch('/api/sigma-rules/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: ruleId, yamlContent: ruleYaml || yamlContent })
      });

      if (res.ok) {
        const data = await res.json();
        setTestResult(data);
        showToast(`Test complete: ${data.matchesCount} hits in last 24h logs. FP Rate: ${data.estimatedFalsePositiveRate}`, '🧪');
      }
    } catch (e) {
      showToast('Failed to execute 24h log test', '❌');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* 1. Header Banner */}
      <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
        <div>
          <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
            <Code className="h-4 w-4 text-[#00ff9d]" /> CUSTOM SIGMA RULES DETECTION ENGINE & LOG TESTER
          </h2>
          <p className="text-[11px] text-[#00ff9daa] mt-0.5">
            Support standard <strong className="text-[#00ff9d]">Sigma rule format (YAML)</strong> for cross-platform log-based detection. Test rules against the last 24 hours of Suricata & Zeek logs to verify false positive rates before enabling.
          </p>
        </div>
        <button type="button"
          onClick={() => {
            fetchRules();
            showToast('Refreshed Sigma rules list.', '🔄');
          }}
          className="p-1.5 rounded bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] hover:border-[#00ff9d]"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* 2. Active Sigma Rules Grid */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
        <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between">
          <span className="font-bold text-[#00ff9d]">ACTIVE SIGMA DETECTION RULES ({rules.length})</span>
          <span className="text-[#00ff9daa]">Live Suricata & Zeek Stream Evaluator</span>
        </div>
        <div className="divide-y divide-[#00ff9d22]">
          {rules.map((rule) => (
            <div key={rule.id} className="p-4 hover:bg-[#1a2332]/50 transition-colors space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-[10px] rounded font-bold border ${
                    rule.level === 'critical' ? 'bg-[#ff475722] text-[#ff4757] border-[#ff475744]' :
                    rule.level === 'high' ? 'bg-[#ffa50222] text-[#ffa502] border-[#ffa50244]' :
                    'bg-[#00ff9d22] text-[#00ff9d] border-[#00ff9d44]'
                  }`}>
                    {rule.level.toUpperCase()}
                  </span>
                  <h3 className="font-bold text-white text-xs">{rule.title}</h3>
                  <span className="text-[#00ff9daa] text-[10px] font-mono">({rule.id})</span>
                </div>

                <div className="flex items-center gap-2">
                  <button type="button"
                    onClick={() => handleTestRule(rule.id, rule.yamlContent)}
                    disabled={isTesting}
                    className="px-2.5 py-1 rounded bg-[#1a2332] border border-[#00ff9d44] text-[#00ff9d] hover:bg-[#00ff9d] hover:text-[#0a0e17] text-[10px] font-bold flex items-center gap-1 transition-all"
                  >
                    <Play className="h-3 w-3" /> TEST AGAINST 24H LOGS
                  </button>
                  <button type="button"
                    onClick={() => handleToggleRule(rule.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#0a0e17] border border-[#00ff9d33] text-[10px] font-bold"
                  >
                    {rule.enabled ? (
                      <span className="text-[#00ff9d] flex items-center gap-1"><ToggleRight className="h-4 w-4 text-[#00ff9d]" /> ENABLED</span>
                    ) : (
                      <span className="text-[#00ff9daa] flex items-center gap-1"><ToggleLeft className="h-4 w-4 text-[#00ff9daa]" /> DISABLED</span>
                    )}
                  </button>
                  <button type="button"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-1 rounded bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757]/40 text-[10px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[#00ff9daa] text-[11px]">{rule.description}</p>

              <div className="flex items-center gap-4 text-[10px] font-mono text-[#00ff9daa]">
                <span>Logsource: <strong className="text-white">{rule.logsource}</strong></span>
                <span>24h Hits: <strong className="text-[#00ff9d]">{rule.hitCount24h}</strong></span>
                <span>Est. FP Rate: <strong className="text-[#ffa502]">{rule.falsePositiveRate}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Sigma Rule Editor & 24h Backtest Engine Form */}
      <form onSubmit={handleCreateRule} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-4">
        <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#00ff9d]" /> WRITE CUSTOM SIGMA RULE (YAML FORMAT)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="sigma-input-1" className="block text-[#00ff9daa] mb-1">Rule Title</label>
            <input id="sigma-input-1"
              type="text"
              placeholder="e.g. Cobalt Strike DNS Beaconing"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
          <div>
            <label htmlFor="sigma-input-2" className="block text-[#00ff9daa] mb-1">Severity Level</label>
            <select id="sigma-input-2"
              value={level}
              onChange={(e) => setLevel(e.target.value as any)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            >
              <option value="critical">CRITICAL</option>
              <option value="high">HIGH</option>
              <option value="medium">MEDIUM</option>
              <option value="low">LOW</option>
            </select>
          </div>
          <div>
            <label htmlFor="sigma-input-3" className="block text-[#00ff9daa] mb-1">Target Logsource</label>
            <select id="sigma-input-3"
              value={logsource}
              onChange={(e) => setLogsource(e.target.value)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            >
              <option value="suricata.http">suricata.http</option>
              <option value="suricata.dns">suricata.dns</option>
              <option value="suricata.ssh">suricata.ssh</option>
              <option value="zeek.dns">zeek.dns</option>
              <option value="suricata.all">suricata.all</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="sigma-input-4" className="block text-[#00ff9daa] mb-1">Sigma Definition (YAML)</label>
            <textarea id="sigma-input-4"
            rows={8}
            value={yamlContent}
            onChange={(e) => setYamlContent(e.target.value)}
            className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] font-mono text-[11px] p-3 rounded focus:outline-none focus:border-[#00ff9d]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleTestRule(undefined, yamlContent)}
            disabled={isTesting}
            className="flex items-center gap-2 bg-[#1a2332] border border-[#00ff9d] text-[#00ff9d] hover:bg-[#00ff9d] hover:text-[#0a0e17] px-4 py-2 rounded font-bold transition-all text-xs"
          >
            <Play className="h-4 w-4" /> TEST RULE AGAINST LAST 24H LOGS
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
          >
            <Plus className="h-4 w-4" /> SAVE & ENABLE SIGMA RULE
          </button>
        </div>
      </form>

      {/* 4. 24h Backtest Result Modal/Box */}
      {testResult && (
        <div className="p-4 rounded-lg border border-[#00ff9d] bg-[#0a0e17] space-y-3 shadow-[0_0_20px_rgba(0,255,157,0.1)]">
          <div className="flex items-center justify-between border-b border-[#00ff9d33] pb-2">
            <h4 className="font-bold text-[#00ff9d] uppercase text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> 24-HOUR LOG BACKTEST EVALUATION REPORT
            </h4>
            <button type="button"
              onClick={() => setTestResult(null)}
              className="text-[#00ff9daa] hover:text-white text-[11px]"
            >
              [Close]
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded bg-[#0f1419] border border-[#00ff9d22]">
              <span className="text-[#00ff9daa] text-[10px] block">Total Logs Scanned</span>
              <span className="text-white font-bold text-sm">{testResult.totalLogsScanned}</span>
            </div>
            <div className="p-2.5 rounded bg-[#0f1419] border border-[#00ff9d22]">
              <span className="text-[#00ff9daa] text-[10px] block">Matches Detected</span>
              <span className="text-[#00ff9d] font-bold text-sm">{testResult.matchesCount}</span>
            </div>
            <div className="p-2.5 rounded bg-[#0f1419] border border-[#00ff9d22]">
              <span className="text-[#00ff9daa] text-[10px] block">Est. False Positive Rate</span>
              <span className="text-[#ffa502] font-bold text-sm">{testResult.estimatedFalsePositiveRate}</span>
            </div>
          </div>

          <div>
            <h5 className="font-bold text-white text-[11px] mb-1">Matching Sample Alerts ({testResult.matchingSamples?.length || 0}):</h5>
            <div className="space-y-1">
              {testResult.matchingSamples?.map((sample: any) => (
                <div key={sample.id} className="p-2 bg-[#0f1419] rounded border border-[#00ff9d22] flex items-center justify-between text-[10px]">
                  <span className="text-[#00ff9d] font-bold">{sample.eventType}</span>
                  <span className="text-white">{sample.description}</span>
                  <span className="text-[#00ff9daa]">{sample.sourceIp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
