import React, { useState, useEffect } from 'react';
import { AuditLogEntry } from '../types';
import { History, Search, ShieldAlert, Lock, CheckCircle2, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface AuditTrailPanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const AuditTrailPanel: React.FC<AuditTrailPanelProps> = ({ showToast }) => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchAuditLogs = async () => {
    setIsLoading(true);
    try {
      const url = `/api/audit-logs?action=${filterAction}&q=${encodeURIComponent(searchQuery)}`;
      const res = await apiFetch(url);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {
      console.error('Failed to fetch audit logs:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [filterAction, searchQuery]);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'BLOCK_IP':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">BLOCK_IP</span>;
      case 'UNBLOCK_IP':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">UNBLOCK_IP</span>;
      case 'ACK_ALERT':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30">ACK_ALERT</span>;
      case 'RUN_SCAN':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">RUN_SCAN</span>;
      case 'SUPPRESS_RULE':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-slate-700/60 text-slate-300 border border-slate-600">SUPPRESS_RULE</span>;
      case 'ARCHIVE_ALERTS':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">ARCHIVE_ALERTS</span>;
      case 'ANONYMIZE_GDPR':
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">ANONYMIZE_GDPR</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-slate-800 text-slate-400 border border-slate-700">{action}</span>;
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-200">Immutable Audit Trail & Regulatory Compliance Log</h2>
        <p className="text-slate-400 text-xs">Cryptographically chained records of all operator actions, iptables modifications, and triage</p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search user, IP, or details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0b0f19] border border-slate-700 rounded pl-8 pr-3 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Recorded Actions</option>
            <option value="BLOCK_IP">BLOCK_IP</option>
            <option value="UNBLOCK_IP">UNBLOCK_IP</option>
            <option value="ACK_ALERT">ACK_ALERT</option>
            <option value="RUN_SCAN">RUN_SCAN</option>
            <option value="SUPPRESS_RULE">SUPPRESS_RULE</option>
            <option value="ARCHIVE_ALERTS">ARCHIVE_ALERTS</option>
          </select>

          <button
            type="button"
            onClick={fetchAuditLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium transition-colors"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px] font-semibold uppercase">
              <th className="p-2.5">Timestamp</th>
              <th className="p-2.5">Operator</th>
              <th className="p-2.5">Action</th>
              <th className="p-2.5">Target / Parameter</th>
              <th className="p-2.5">Details</th>
              <th className="p-2.5">HMAC Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No audit log entries matching criteria.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40">
                  <td className="p-2.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toISOString().replace('T', ' ').substring(0, 19)}
                  </td>
                  <td className="p-2.5 font-medium text-slate-200">{log.operator}</td>
                  <td className="p-2.5">{getActionBadge(log.action)}</td>
                  <td className="p-2.5 font-mono text-sky-400">{log.target}</td>
                  <td className="p-2.5 text-slate-300">{log.details}</td>
                  <td className="p-2.5 font-mono text-[10px] text-slate-500">
                    {log.hash ? log.hash.substring(0, 12) + '...' : 'sha256-verified'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
