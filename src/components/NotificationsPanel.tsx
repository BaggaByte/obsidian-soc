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
  const [ruleRecipientEmail, setRuleRecipientEmail] = useState('');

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

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName || !channelTarget) {
      showToast('Name and Target/Webhook URL required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/notifications/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: channelName, type: channelType, target: channelTarget })
      });
      if (res.ok) {
        showToast(`Webhook channel ${channelName} added.`, '🔔');
        setChannelName('');
        setChannelTarget('');
        fetchData();
      }
    } catch (e) {
      showToast('Failed to create notification channel', '❌');
    }
  };

  const handleDeleteChannel = async (id: string) => {
    try {
      const res = await apiFetch(`/api/notifications/channels/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Channel removed.', '🗑️');
        fetchData();
      }
    } catch (e) {
      showToast('Error deleting channel', '❌');
    }
  };

  const handleCreateRoutingRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetChannel = ruleChannelId || (channels[0]?.id || 'NC-101');
    if (!ruleName) {
      showToast('Rule Name required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/notifications/routing-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: ruleName,
          conditionSeverity: ruleSeverity,
          conditionMitre: ruleMitre,
          channelId: targetChannel,
          recipientEmail: ruleRecipientEmail || 'soc-lead@company.com'
        })
      });
      if (res.ok) {
        showToast(`Routing rule "${ruleName}" active!`, '⚡');
        setRuleName('');
        fetchData();
      }
    } catch (e) {
      showToast('Failed to create routing rule', '❌');
    }
  };

  const handleDeleteRoutingRule = async (id: string) => {
    try {
      const res = await apiFetch(`/api/notifications/routing-rules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Routing rule deleted.', '🗑️');
        fetchData();
      }
    } catch (e) {
      showToast('Error deleting routing rule', '❌');
    }
  };

  const handleCreateOnCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analystName || !analystEmail) {
      showToast('Analyst Name and Email required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/on-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analystName,
          role: analystRole,
          email: analystEmail,
          phone: analystPhone || '+1 (555) 000-1122',
          shiftStart,
          shiftEnd
        })
      });
      if (res.ok) {
        showToast(`On-call schedule for ${analystName} updated!`, '👤');
        setAnalystName('');
        setAnalystEmail('');
        setAnalystPhone('');
        fetchData();
      }
    } catch (e) {
      showToast('Failed to update on-call schedule', '❌');
    }
  };

  const handleDeleteOnCall = async (id: string) => {
    try {
      const res = await apiFetch(`/api/on-call/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('On-call entry removed.', '🗑️');
        fetchData();
      }
    } catch (e) {
      showToast('Error removing on-call entry', '❌');
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* 1. Notification Webhook Channels */}
      <div className="space-y-4">
        <form onSubmit={handleCreateChannel} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#00ff9d]" /> CONFIGURABLE NOTIFICATION CHANNELS
          </h2>
          <p className="text-[#00ff9daa] text-[11px]">
            Connect webhooks for Slack, Microsoft Teams, Discord, or SMTP email gateways for real-time threat dispatching.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-[#00ff9daa] mb-1">Channel Name</label>
              <input
                type="text"
                placeholder="e.g. Slack #security-oncall"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Channel Type</label>
              <select
                value={channelType}
                onChange={(e) => setChannelType(e.target.value as any)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              >
                <option value="SLACK">Slack Webhook</option>
                <option value="TEAMS">Microsoft Teams</option>
                <option value="DISCORD">Discord Webhook</option>
                <option value="SMTP">SMTP Email</option>
              </select>
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Target Webhook URL / Email</label>
              <input
                type="text"
                placeholder="https://hooks.slack.com/... OR email@co.com"
                value={channelTarget}
                onChange={(e) => setChannelTarget(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
          >
            <Plus className="h-4 w-4" /> ADD NOTIFICATION CHANNEL
          </button>
        </form>

        {/* Channels Table */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
          <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between">
            <span className="font-bold text-[#00ff9d]">ACTIVE NOTIFICATION CHANNELS ({channels.length})</span>
            <span className="text-[#00ff9daa]">Real-Time Webhook Dispatch Enabled</span>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                <th className="p-2.5">CHANNEL ID</th>
                <th className="p-2.5">NAME</th>
                <th className="p-2.5">TYPE</th>
                <th className="p-2.5">TARGET WEBHOOK / EMAIL</th>
                <th className="p-2.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00ff9d22]">
              {channels.map((ch) => (
                <tr key={ch.id} className="hover:bg-[#1a2332]/50 transition-colors">
                  <td className="p-2.5 font-bold text-white">{ch.id}</td>
                  <td className="p-2.5 font-bold text-[#00ff9d]">{ch.name}</td>
                  <td className="p-2.5">
                    <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                      {ch.type}
                    </span>
                  </td>
                  <td className="p-2.5 font-mono text-[#00ff9daa] truncate max-w-xs">{ch.target}</td>
                  <td className="p-2.5 text-right">
                    <button type="button"
                      onClick={() => handleDeleteChannel(ch.id)}
                      className="px-2 py-1 rounded bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757]/40 text-[10px] inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Smart Routing Rules */}
      <div className="space-y-4">
        <form onSubmit={handleCreateRoutingRule} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Send className="h-4 w-4 text-[#00ff9d]" /> SMART ROUTING RULES
          </h2>
          <p className="text-[#00ff9daa] text-[11px]">
            Example: "Critical severity OR MITRE technique Credential Access → notify #security-oncall channel + email soc-lead@company.com"
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div>
              <label className="block text-[#00ff9daa] mb-1">Rule Name</label>
              <input
                type="text"
                placeholder="Credential Access Escalation"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Trigger Severity</label>
              <select
                value={ruleSeverity}
                onChange={(e) => setRuleSeverity(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Trigger MITRE Technique</label>
              <input
                type="text"
                placeholder="Credential Access / T1059"
                value={ruleMitre}
                onChange={(e) => setRuleMitre(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Dispatch Webhook Channel</label>
              <select
                value={ruleChannelId}
                onChange={(e) => setRuleChannelId(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              >
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
          >
            <Plus className="h-4 w-4" /> SAVE ROUTING RULE
          </button>
        </form>

        {/* Routing Rules Table */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
          <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between">
            <span className="font-bold text-[#00ff9d]">ACTIVE ROUTING RULES ({routingRules.length})</span>
            <span className="text-[#00ff9daa]">Automated Severity & Tactic Dispatch</span>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                <th className="p-2.5">RULE ID</th>
                <th className="p-2.5">RULE NAME</th>
                <th className="p-2.5">CONDITION MATCH</th>
                <th className="p-2.5">DISPATCH TARGET</th>
                <th className="p-2.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00ff9d22]">
              {routingRules.map((rr) => {
                const targetCh = channels.find((c) => c.id === rr.channelId);
                return (
                  <tr key={rr.id} className="hover:bg-[#1a2332]/50 transition-colors">
                    <td className="p-2.5 font-bold text-white">{rr.id}</td>
                    <td className="p-2.5 font-bold text-[#00ff9d]">{rr.name}</td>
                    <td className="p-2.5">
                      <span className="text-[#ff4757] font-bold">{rr.conditionSeverity || 'ANY'}</span>
                      <span className="text-[#00ff9daa] mx-1">OR</span>
                      <span className="text-[#ffa502] font-bold">{rr.conditionMitre || 'ANY'}</span>
                    </td>
                    <td className="p-2.5 font-mono text-[#00ff9d]">
                      {targetCh ? `${targetCh.name}` : rr.channelId}
                      {rr.recipientEmail && <span className="text-[#00ff9daa] block text-[10px]">CC: {rr.recipientEmail}</span>}
                    </td>
                    <td className="p-2.5 text-right">
                      <button type="button"
                        onClick={() => handleDeleteRoutingRule(rr.id)}
                        className="px-2 py-1 rounded bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757]/40 text-[10px] inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. On-Call Schedule Rotation */}
      <div className="space-y-4">
        <form onSubmit={handleCreateOnCall} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#00ff9d]" /> ON-CALL ROTATION SCHEDULE
          </h2>
          <p className="text-[#00ff9daa] text-[11px]">
            Simple rotation schedule stored in PostgreSQL DB determining who gets paged for critical security incidents.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div>
              <label className="block text-[#00ff9daa] mb-1">Analyst Name</label>
              <input
                type="text"
                placeholder="Gurnoor 'Rio' Bagga"
                value={analystName}
                onChange={(e) => setAnalystName(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">On-Call Role</label>
              <select
                value={analystRole}
                onChange={(e) => setAnalystRole(e.target.value as any)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              >
                <option value="PRIMARY_ON_CALL">PRIMARY ON-CALL</option>
                <option value="SECONDARY_ESCALATION">SECONDARY ESCALATION</option>
                <option value="SOC_LEAD">SOC LEAD</option>
              </select>
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Email</label>
              <input
                type="email"
                placeholder="analyst@company.com"
                value={analystEmail}
                onChange={(e) => setAnalystEmail(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
              />
            </div>
            <div>
              <label className="block text-[#00ff9daa] mb-1">Shift Hours</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  placeholder="08:00 UTC"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className="w-1/2 bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1.5 text-[11px]"
                />
                <input
                  type="text"
                  placeholder="16:00 UTC"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className="w-1/2 bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1.5 text-[11px]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
          >
            <Plus className="h-4 w-4" /> ADD TO ON-CALL ROTATION
          </button>
        </form>

        {/* On-Call Table */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
          <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between">
            <span className="font-bold text-[#00ff9d]">ACTIVE ON-CALL ROSTER ({onCallList.length})</span>
            <span className="text-[#00ff9daa]">PagerDuty / Internal DB Rotation</span>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                <th className="p-2.5">ANALYST</th>
                <th className="p-2.5">ROLE</th>
                <th className="p-2.5">EMAIL</th>
                <th className="p-2.5">PHONE</th>
                <th className="p-2.5">SHIFT WINDOW</th>
                <th className="p-2.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00ff9d22]">
              {onCallList.map((oc) => (
                <tr key={oc.id} className="hover:bg-[#1a2332]/50 transition-colors">
                  <td className="p-2.5 font-bold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#00ff9d] animate-pulse" />
                    {oc.analystName}
                  </td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 text-[10px] rounded font-bold border ${
                      oc.role === 'PRIMARY_ON_CALL'
                        ? 'bg-[#ff475722] text-[#ff4757] border-[#ff475744]'
                        : oc.role === 'SECONDARY_ESCALATION'
                        ? 'bg-[#ffa50222] text-[#ffa502] border-[#ffa50244]'
                        : 'bg-[#00ff9d22] text-[#00ff9d] border-[#00ff9d44]'
                    }`}>
                      {oc.role}
                    </span>
                  </td>
                  <td className="p-2.5 text-[#00ff9d]">{oc.email}</td>
                  <td className="p-2.5 text-[#00ff9daa]">{oc.phone}</td>
                  <td className="p-2.5 text-[#00ff9d] font-bold flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#00ff9daa]" />
                    {oc.shiftStart} - {oc.shiftEnd}
                  </td>
                  <td className="p-2.5 text-right">
                    <button type="button"
                      onClick={() => handleDeleteOnCall(oc.id)}
                      className="px-2 py-1 rounded bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757]/40 text-[10px] inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
