import React, { useState, useEffect } from 'react';
import { SystemSettings, SuppressionRule } from '../types';
import { Settings, ArrowLeft, Database, Sliders, Save, Code, Filter, Plus, Trash2, ShieldCheck, History, Bell, HardDrive, Activity, Server, FileText } from 'lucide-react';
import { AuditTrailPanel } from '../components/AuditTrailPanel';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { RetentionAndArchivePanel } from '../components/RetentionAndArchivePanel';
import { SelfMonitoringPanel } from '../components/SelfMonitoringPanel';
import { SensorManagementPanel } from '../components/SensorManagementPanel';
import { SigmaRulesPanel } from '../components/SigmaRulesPanel';
import { apiFetch } from '../lib/apiClient';

interface SettingsPageProps {
  settings: SystemSettings;
  setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
  onReturnToDashboard: () => void;
  showToast: (msg: string, icon?: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  setSettings,
  onReturnToDashboard,
  showToast
}) => {
  const [activeTab, setActiveTab] = useState<'node' | 'health' | 'sensors' | 'sigma' | 'suppression' | 'audit' | 'notifications' | 'retention' | 'about'>('node');
  const [suppressionRules, setSuppressionRules] = useState<SuppressionRule[]>([]);
  const [newSourceIp, setNewSourceIp] = useState('');
  const [newSignatureId, setNewSignatureId] = useState('');
  const [newEventTime, setNewEventType] = useState('');
  const [newReason, setNewReason] = useState('');

  const fetchSuppressionRules = async () => {
    try {
      const res = await apiFetch('/api/suppression-rules');
      if (res.ok) {
        const data = await res.json();
        setSuppressionRules(data);
      }
    } catch (e) {
      console.error('Failed to fetch suppression rules:', e);
    }
  };

  useEffect(() => {
    fetchSuppressionRules();
  }, []);

  const handleSave = () => {
    showToast('Settings saved to local config.', '💾');
  };

  const handleAddSuppressionRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceIp && !newSignatureId && !newEventTime) {
      showToast('Specify Source IP, Signature ID, or Event Type', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/suppression-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceIp: newSourceIp || '*',
          signatureId: newSignatureId || '*',
          eventType: newEventTime || '*',
          reason: newReason || 'Analyst suppression rule'
        })
      });
      if (res.ok) {
        showToast('Suppression rule created successfully!', '🛡️');
        setNewSourceIp('');
        setNewSignatureId('');
        setNewEventType('');
        setNewReason('');
        fetchSuppressionRules();
      }
    } catch (e) {
      showToast('Error adding suppression rule', '❌');
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await apiFetch(`/api/suppression-rules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Suppression rule ${id} removed.`, '🗑️');
        fetchSuppressionRules();
      }
    } catch (e) {
      showToast('Error deleting suppression rule', '❌');
    }
  };

  return (
    <div className="p-6 font-mono text-xs space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#00ff9d33] pb-4">
        <h1 className="text-xl font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
          <Settings className="h-6 w-6 text-[#00ff9d]" /> ⚙️ SYSTEM CONFIGURATION
        </h1>

        <button type="button"
          onClick={onReturnToDashboard}
          className="flex items-center gap-2 px-4 py-2 rounded bg-[#1a2332] border border-[#00ff9d66] text-[#00ff9d] hover:border-[#00ff9d] font-bold text-xs shadow-[0_0_10px_rgba(0,255,157,0.2)] transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> RETURN TO COMMAND CENTER
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap border-b border-[#00ff9d33]">
        <button type="button"
          onClick={() => setActiveTab('node')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'node'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          🔧 NODE SETTINGS
        </button>
        <button type="button"
          onClick={() => setActiveTab('health')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'health'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          💚 HEALTH & /health
        </button>
        <button type="button"
          onClick={() => setActiveTab('sensors')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'sensors'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          📡 REMOTE SENSORS
        </button>
        <button type="button"
          onClick={() => setActiveTab('sigma')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'sigma'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          ⚡ SIGMA RULES & TESTER
        </button>
        <button type="button"
          onClick={() => setActiveTab('suppression')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'suppression'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          🛡️ SUPPRESSION RULES ({suppressionRules.length})
        </button>
        <button type="button"
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'audit'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          📜 IMMUTABLE AUDIT TRAIL
        </button>
        <button type="button"
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'notifications'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          🔔 NOTIFICATIONS & ON-CALL
        </button>
        <button type="button"
          onClick={() => setActiveTab('retention')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'retention'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          💾 RETENTION & ARCHIVE
        </button>
        <button type="button"
          onClick={() => setActiveTab('about')}
          className={`px-4 py-2 font-bold uppercase transition-all border-b-2 ${
            activeTab === 'about'
              ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
              : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
          }`}
        >
          ℹ️ ABOUT OBSIDIAN
        </button>
      </div>

      {/* Tab: Self-Monitoring Health */}
      {activeTab === 'health' && <SelfMonitoringPanel showToast={showToast} />}

      {/* Tab: Sensor Management */}
      {activeTab === 'sensors' && <SensorManagementPanel showToast={showToast} />}

      {/* Tab: Sigma Detection Rules */}
      {activeTab === 'sigma' && <SigmaRulesPanel showToast={showToast} />}

      {/* Tab 1: Node Settings */}
      {activeTab === 'node' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <Database className="h-4 w-4" /> DATABASE CONNECTIVITY
            </h2>
            <div className="bg-[#0a0e17] border border-[#00ff9d44] p-3 rounded text-[#00ff9d] font-mono leading-relaxed">
              <div>DB_PATH: /database/soc_data.db</div>
              <div>STATUS: CONNECTED</div>
              <div>DRIVER: SQLITE3 (In-Memory IndexedDB Proxy)</div>
              <div>DEDUPLICATION: 15-MIN HASH WINDOW (signature_id + src_ip + dest_ip)</div>
            </div>
          </div>

          <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/60 p-4 space-y-4">
            <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <Sliders className="h-4 w-4" /> SENSOR SENSITIVITY
            </h2>

            <div>
              <div className="flex justify-between text-[#00ff9daa] mb-1">
                <span>IDS Threshold (Packets/sec)</span>
                <span className="font-bold text-[#00ff9d]">{settings.idsThreshold} pps</span>
              </div>
              <input
                type="range"
                min="10"
                max="500"
                value={settings.idsThreshold}
                onChange={(e) => setSettings({ ...settings, idsThreshold: Number(e.target.value) })}
                className="w-full accent-[#00ff9d]"
              />
            </div>

            <div className="flex items-center justify-between border-t border-[#00ff9d22] pt-3">
              <div>
                <span className="font-bold text-[#00ff9d] block">ENABLE AUTO-BLOCKING (IPS MODE)</span>
                <span className="text-[10px] text-[#00ff9daa]">Automatically null-route IPs triggering critical threshold alerts</span>
              </div>
              <button type="button"
                onClick={() => setSettings({ ...settings, ipsAutoBlock: !settings.ipsAutoBlock })}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  settings.ipsAutoBlock ? 'bg-[#00ff9d]' : 'bg-[#0a0e17] border border-[#00ff9d33]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#0d1117] transition-transform ${
                    settings.ipsAutoBlock ? 'transform translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          <button type="button"
            onClick={handleSave}
            className="flex items-center justify-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-6 py-2.5 rounded font-bold transition-all text-xs shadow-[0_0_15px_rgba(0,255,157,0.4)]"
          >
            <Save className="h-4 w-4" /> SAVE CONFIGURATION
          </button>
        </div>
      )}

      {/* Tab 2: Suppression Rules */}
      {activeTab === 'suppression' && (
        <div className="space-y-6">
          {/* Add Rule Form */}
          <form onSubmit={handleAddSuppressionRule} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <Plus className="h-4 w-4" /> CREATE ALERT SUPPRESSION RULE
            </h2>
            <p className="text-[#00ff9daa] text-[11px]">
              Suppress known false positives or expected diagnostic traffic (e.g. ignore src_ip 10.0.0.5 for signature 2016616).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div>
                <label htmlFor="settings-input-1" className="block text-[#00ff9daa] mb-1">Source IP (e.g., 10.0.0.5 or *)</label>
                  <input id="settings-input-1"
                  type="text"
                  placeholder="10.0.0.5"
                  value={newSourceIp}
                  onChange={(e) => setNewSourceIp(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
                />
              </div>
              <div>
                <label htmlFor="settings-input-2" className="block text-[#00ff9daa] mb-1">Signature ID (e.g., 2016616)</label>
                  <input id="settings-input-2"
                  type="text"
                  placeholder="2016616"
                  value={newSignatureId}
                  onChange={(e) => setNewSignatureId(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
                />
              </div>
              <div>
                <label htmlFor="settings-input-3" className="block text-[#00ff9daa] mb-1">Event Type (Optional)</label>
                  <input id="settings-input-3"
                  type="text"
                  placeholder="Suricata: ET SCAN..."
                  value={newEventTime}
                  onChange={(e) => setNewEventType(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
                />
              </div>
              <div>
                <label htmlFor="settings-input-4" className="block text-[#00ff9daa] mb-1">Reason / Notes</label>
                  <input id="settings-input-4"
                  type="text"
                  placeholder="Internal Scanner"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
            >
              <ShieldCheck className="h-4 w-4" /> ADD SUPPRESSION RULE
            </button>
          </form>

          {/* Active Suppression Rules Table */}
          <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
            <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between">
              <span className="font-bold text-[#00ff9d]">ACTIVE SUPPRESSION RULES</span>
              <span className="text-[#00ff9daa]">{suppressionRules.length} Rule(s) Configured</span>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                  <th className="p-2">RULE ID</th>
                  <th className="p-2">SOURCE IP</th>
                  <th className="p-2">SIGNATURE ID</th>
                  <th className="p-2">EVENT TYPE</th>
                  <th className="p-2">REASON</th>
                  <th className="p-2 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff9d22]">
                {suppressionRules.length > 0 ? (
                  suppressionRules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-[#1a2332]/60 transition-colors">
                      <td className="p-2 font-bold text-white">{rule.id}</td>
                      <td className="p-2 text-[#00ff9d]">{rule.sourceIp || '*'}</td>
                      <td className="p-2 text-[#ffa502] font-mono">{rule.signatureId || '*'}</td>
                      <td className="p-2 text-[#00ff9daa] truncate max-w-xs">{rule.eventType || '*'}</td>
                      <td className="p-2 text-[#00ff9daa]">{rule.reason}</td>
                      <td className="p-2 text-right">
                        <button type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="px-2 py-1 rounded bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757]/40 text-[10px] inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#00ff9daa]">
                      No active suppression rules. All alerts will be processed and logged.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Immutable Audit Trail */}
      {activeTab === 'audit' && <AuditTrailPanel showToast={showToast} />}

      {/* Tab 4: Notifications & On-Call */}
      {activeTab === 'notifications' && <NotificationsPanel showToast={showToast} />}

      {/* Tab 5: Retention & Archive */}
      {activeTab === 'retention' && <RetentionAndArchivePanel showToast={showToast} />}

      {/* Tab 6: About Obsidian */}
      {activeTab === 'about' && (
        <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/60 p-6 space-y-6 leading-relaxed">
          <div>
            <h2 className="text-base font-bold uppercase text-[#00ff9d] tracking-widest border-b border-[#00ff9d33] pb-2">
              OBSIDIAN SOC PLATFORM
            </h2>
            <div className="mt-3 space-y-1 text-[#00ff9daa]">
              <p><strong className="text-white">Version:</strong> 2.4.1-STABLE</p>
              <p><strong className="text-white">Developed by:</strong> Gurnoor "Rio" Bagga</p>
              <p><strong className="text-white">Role:</strong> BCA Cybersecurity Student @ CU</p>
            </div>
          </div>

          <div className="border-t border-[#00ff9d22] pt-4">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] mb-3 flex items-center gap-1.5">
              <Code className="h-4 w-4" /> TECHNOLOGY STACK
            </h3>
            <ul className="list-disc list-inside space-y-1 text-[#00ff9daa]">
              <li><strong className="text-white">Frontend:</strong> React 18, Vite, Tailwind CSS, Recharts</li>
              <li><strong className="text-white">Backend & Telemetry:</strong> Multithreaded Telemetry Engine, TypeScript, Node.js</li>
              <li><strong className="text-white">Networking & IDS:</strong> Scapy Packet Analyzer & Synthetic Traffic Generator</li>
              <li><strong className="text-white">Database:</strong> SQLite3 Schema Compatible Persistence Engine</li>
              <li><strong className="text-white">Intel:</strong> IP-API Geolocation & Threat Correlation Engine</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
