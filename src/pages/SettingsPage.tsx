import React, { useState, useEffect } from 'react';
import { SystemSettings, SuppressionRule } from '../types';
import { Settings, ArrowLeft, Database, Save, Filter, Plus, Trash2, ShieldCheck, History, Bell, HardDrive, Activity, Server, FileText, Lock } from 'lucide-react';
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
    showToast('Platform settings saved successfully.', '💾');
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
        showToast(`Suppression rule removed.`, '🗑️');
        fetchSuppressionRules();
      }
    } catch (e) {
      showToast('Error deleting suppression rule', '❌');
    }
  };

  return (
    <div className="p-6 text-xs space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-blue-400" />
          <div>
            <h1 className="text-base font-semibold text-white">System Configuration & Administration</h1>
            <p className="text-slate-400 text-xs mt-0.5">Control ingestion pipelines, sensors, rules, audit logs and retention</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnToDashboard}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to Dashboard
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2">
        {[
          { id: 'node', label: 'Daemon & Hardening', icon: Lock },
          { id: 'health', label: 'Self-Monitoring (/health)', icon: Activity },
          { id: 'sensors', label: 'Sensor Grid (mTLS)', icon: Server },
          { id: 'sigma', label: 'Sigma Detections', icon: FileText },
          { id: 'suppression', label: 'Suppression Rules', icon: Filter },
          { id: 'audit', label: 'Audit Trail & Compliance', icon: History },
          { id: 'notifications', label: 'Routing & On-Call', icon: Bell },
          { id: 'retention', label: 'Retention & Cold Archive', icon: HardDrive },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-[#111827] border border-slate-800 rounded-lg p-5">
        {/* Node & Hardening Tab */}
        {activeTab === 'node' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-200">Daemon & Platform Hardening Controls</h2>
              <p className="text-slate-400 text-xs">Configure real-time Suricata tailer polling and threat intelligence parameters</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Suricata EVE JSON Path</label>
                <input
                  type="text"
                  value={settings.suricataPath || '/var/log/suricata/eve.json'}
                  onChange={(e) => setSettings({ ...settings, suricataPath: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Log Polling Interval (Seconds)</label>
                <input
                  type="number"
                  value={settings.pollingInterval || 3}
                  onChange={(e) => setSettings({ ...settings, pollingInterval: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">IPS Automated Drop Response</label>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="ips-auto-block"
                    checked={settings.ipsAutoBlock ?? true}
                    onChange={(e) => setSettings({ ...settings, ipsAutoBlock: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-0"
                  />
                  <label htmlFor="ips-auto-block" className="text-slate-300">
                    Enable automated iptables drops on high confidence critical alerts
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={handleSave}
                className="flex items-center gap-1.5 px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
              >
                <Save className="h-3.5 w-3.5" /> Save Hardening Configuration
              </button>
            </div>
          </div>
        )}

        {/* Self Monitoring */}
        {activeTab === 'health' && <SelfMonitoringPanel showToast={showToast} />}

        {/* Sensors */}
        {activeTab === 'sensors' && <SensorManagementPanel showToast={showToast} />}

        {/* Sigma Rules */}
        {activeTab === 'sigma' && <SigmaRulesPanel showToast={showToast} />}

        {/* Suppression Rules */}
        {activeTab === 'suppression' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-200">Alert Noise Suppression & Whitelisting</h2>
              <p className="text-slate-400 text-xs">Mute known false positive signatures or internal testing IPs</p>
            </div>

            <form onSubmit={handleAddSuppressionRule} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Source IP</label>
                <input
                  type="text"
                  placeholder="e.g. 10.0.0.5 or *"
                  value={newSourceIp}
                  onChange={(e) => setNewSourceIp(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Signature ID (SID)</label>
                <input
                  type="text"
                  placeholder="e.g. 2016616 or *"
                  value={newSignatureId}
                  onChange={(e) => setNewSignatureId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Event Type / Description</label>
                <input
                  type="text"
                  placeholder="e.g. CobaltStrike or *"
                  value={newEventTime}
                  onChange={(e) => setNewEventType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Rule
                </button>
              </div>
            </form>

            <div className="overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px] font-semibold uppercase">
                    <th className="p-2.5">Source IP</th>
                    <th className="p-2.5">Signature ID</th>
                    <th className="p-2.5">Event Pattern</th>
                    <th className="p-2.5">Reason</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {suppressionRules.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-500">
                        No active noise suppression rules.
                      </td>
                    </tr>
                  ) : (
                    suppressionRules.map((rule) => (
                      <tr key={rule.id} className="hover:bg-slate-800/40">
                        <td className="p-2.5 font-mono text-sky-400">{rule.sourceIp}</td>
                        <td className="p-2.5 font-mono text-slate-300">{rule.signatureId}</td>
                        <td className="p-2.5 text-slate-200">{rule.eventType}</td>
                        <td className="p-2.5 text-slate-400">{rule.reason}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="text-slate-500 hover:text-rose-400 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Audit Trail */}
        {activeTab === 'audit' && <AuditTrailPanel showToast={showToast} />}

        {/* Notifications */}
        {activeTab === 'notifications' && <NotificationsPanel showToast={showToast} />}

        {/* Retention */}
        {activeTab === 'retention' && <RetentionAndArchivePanel showToast={showToast} />}
      </div>
    </div>
  );
};
