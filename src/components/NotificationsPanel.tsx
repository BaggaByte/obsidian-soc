import React, { useState, useEffect } from 'react';
import { NotificationChannel, RoutingRule, OnCallSchedule } from '../types';
import { Bell, Plus, Trash2, Send, Mail, MessageSquare, ShieldAlert, UserCheck, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface NotificationsPanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ showToast }) => {
  const [channels, setChannels] = useState<NotificationChannel[]>([]);
  const [routingRules, setRoutingRules] = useState<RoutingRule[]>([]);
  const [onCallList, setOnCallList] = useState<OnCallSchedule[]>([]);

  // Form states for Channels
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<'SLACK' | 'TEAMS' | 'DISCORD' | 'SMTP'>('SLACK');
  const [channelTarget, setChannelTarget] = useState('');

  // Form states for Routing Rules
  const [ruleName, setRuleName] = useState('');
  const [ruleSeverity, setRuleSeverity] = useState('CRITICAL');
  const [ruleMitre, setRuleMitre] = useState('Credential Access');
  const [ruleChannelId, setRuleChannelId] = useState('');

  // Form states for On-Call
  const [analystName, setAnalystName] = useState('');
  const [analystRole, setAnalystRole] = useState<'PRIMARY_ON_CALL' | 'SECONDARY_ESCALATION' | 'SOC_LEAD'>('PRIMARY_ON_CALL');
  const [analystEmail, setAnalystEmail] = useState('');
  const [analystPhone, setAnalystPhone] = useState('');
  const [shiftStart, setShiftStart] = useState('08:00 UTC');
  const [shiftEnd, setShiftEnd] = useState('16:00 UTC');

  const fetchData = async () => {
    try {
      const [resCh, resRr, resOc] = await Promise.all([
        apiFetch('/api/notifications/channels'),
        apiFetch('/api/notifications/routing-rules'),
        apiFetch('/api/on-call')
      ]);

      if (resCh.ok) setChannels(await resCh.json());
      if (resRr.ok) {
        const rules = await resRr.json();
        setRoutingRules(rules);
        if (rules.length > 0 && !ruleChannelId) {
          setRuleChannelId(rules[0].channelId);
        }
      }
      if (resOc.ok) setOnCallList(await resOc.json());
    } catch (e) {
      console.error('Failed to fetch notifications data:', e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName || !channelTarget) {
      showToast('Channel Name and Webhook / Target required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/notifications/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: channelName, type: channelType, target: channelTarget })
      });
      if (res.ok) {
        showToast(`Created channel ${channelName}`, '🔔');
        setChannelName('');
        setChannelTarget('');
        fetchData();
      }
    } catch (e) {
      showToast('Error creating notification channel', '❌');
    }
  };

  const handleTestChannel = async (id: string) => {
    try {
      const res = await apiFetch(`/api/notifications/channels/${id}/test`, { method: 'POST' });
      if (res.ok) {
        showToast('Webhook payload dispatched successfully!', '🚀');
      }
    } catch (e) {
      showToast('Error testing notification channel', '❌');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-200">Incident Escalation & Notification Routing</h2>
        <p className="text-slate-400 text-xs">Manage webhooks (Slack, Teams, Discord, SMTP) and on-call analyst escalation rotas</p>
      </div>

      {/* Grid: Channels & On-Call */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Create Channel */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Add Notification Channel</div>
          <form onSubmit={handleAddChannel} className="space-y-3">
            <div>
              <label className="block text-slate-400 text-[11px] mb-1">Channel Label</label>
              <input
                type="text"
                placeholder="e.g. #soc-incidents-critical"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Provider Type</label>
                <select
                  value={channelType}
                  onChange={(e) => setChannelType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="SLACK">Slack Incoming Webhook</option>
                  <option value="TEAMS">Microsoft Teams</option>
                  <option value="DISCORD">Discord Alert Webhook</option>
                  <option value="SMTP">SMTP Email Relay</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Webhook URL / Endpoint</label>
                <input
                  type="text"
                  placeholder="https://hooks.slack.com/..."
                  value={channelTarget}
                  onChange={(e) => setChannelTarget(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Save Channel
            </button>
          </form>

          {/* List of active channels */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="text-slate-400 text-[11px] font-semibold uppercase">Configured Endpoints ({channels.length})</div>
            {channels.map((ch) => (
              <div key={ch.id} className="p-2.5 rounded border border-slate-800 bg-[#0b0f19] flex items-center justify-between">
                <div>
                  <div className="font-medium text-slate-200">{ch.name}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{ch.type}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTestChannel(ch.id)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-medium"
                >
                  <Send className="h-3 w-3 inline mr-1 text-sky-400" /> Send Test
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* On-Call Shift Management */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Active On-Call Rotation & Roster</div>
          <div className="space-y-2">
            {onCallList.length === 0 ? (
              <div className="p-4 text-center text-slate-500">No on-call schedules populated.</div>
            ) : (
              onCallList.map((oc) => (
                <div key={oc.id} className="p-3 rounded border border-slate-800 bg-[#0b0f19] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200">{oc.analystName}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                      {oc.role}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px] font-mono flex items-center justify-between">
                    <span>{oc.email}</span>
                    <span className="text-slate-300">{oc.shiftStart} - {oc.shiftEnd}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
