import React, { useState, useEffect } from 'react';
import { AuditLogEntry } from '../types';
import { History, Search, ShieldAlert, Lock, CheckCircle2, Sliders, RefreshCw, AlertOctagon } from 'lucide-react';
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
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#ff475722] text-[#ff4757] border border-[#ff475744]">🛑 BLOCK_IP</span>;
      case 'UNBLOCK_IP':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">🔓 UNBLOCK_IP</span>;
      case 'ACK_ALERT':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#1e90ff22] text-[#1e90ff] border border-[#1e90ff44]">✅ ACK_ALERT</span>;
      case 'RUN_SCAN':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#eccc6822] text-[#eccc68] border border-[#eccc6844]">📡 RUN_SCAN</span>;
      case 'SUPPRESS_RULE':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#a4b0be22] text-[#a4b0be] border border-[#a4b0be44]">🛡️ SUPPRESS_RULE</span>;
      case 'ARCHIVE_ALERTS':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#70a1ff22] text-[#70a1ff] border border-[#70a1ff44]">📦 ARCHIVE_ALERTS</span>;
      case 'ANONYMIZE_GDPR':
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#70a1ff22] text-[#2ed573] border border-[#2ed57344]">🔒 ANONYMIZE_GDPR</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-[#00ff9d11] text-[#00ff9daa] border border-[#00ff9d22]">{action}</span>;
    }
  };

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Header Banner */}
      <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
        <div>
          <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#00ff9d]" /> IMMUTABLE APPEND-ONLY AUDIT LOG
          </h2>
          <p className="text-[11px] text-[#00ff9daa] mt-0.5">
            Strict compliance logging retained for 1+ years. All actions (IP blocks, unblocks, scan runs, suppression rules) are cryptographically indexed. Reversing an action creates a new record and never deletes historical trace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44] text-[10px] font-bold flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> NO SOFT DELETES
          </span>
          <button type="button"
            onClick={() => {
              fetchAuditLogs();
              showToast('Audit trail refreshed.', '🔄');
            }}
            className="p-1.5 rounded bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] hover:border-[#00ff9d]"
            title="Refresh Audit Logs"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#0f1419] p-3 rounded border border-[#00ff9d22]">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#00ff9daa]" />
          <input
            type="text"
            placeholder="Search by analyst, target IP, alert ID, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#0a0e17] border border-[#00ff9d33] rounded text-[#00ff9d] placeholder-[#00ff9d66] focus:outline-none focus:border-[#00ff9d]"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[#00ff9daa] text-[11px] whitespace-nowrap">Action Type:</span>
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="bg-[#0a0e17] border border-[#00ff9d33] rounded text-[#00ff9d] px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
          >
            <option value="ALL">ALL ACTIONS</option>
            <option value="BLOCK_IP">BLOCK_IP</option>
            <option value="UNBLOCK_IP">UNBLOCK_IP</option>
            <option value="ACK_ALERT">ACK_ALERT</option>
            <option value="RUN_SCAN">RUN_SCAN</option>
            <option value="SUPPRESS_RULE">SUPPRESS_RULE</option>
            <option value="ARCHIVE_ALERTS">ARCHIVE_ALERTS</option>
            <option value="ANONYMIZE_GDPR">ANONYMIZE_GDPR</option>
            <option value="UPDATE_SETTINGS">UPDATE_SETTINGS</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
        <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between text-xs font-bold text-[#00ff9d]">
          <span>AUDIT LOG RECORDS ({logs.length})</span>
          <span className="text-[10px] text-[#00ff9daa]">1 Year Retention Minimum • PostgreSQL / Append-Only Log</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                <th className="p-2.5">ID</th>
                <th className="p-2.5">TIMESTAMP</th>
                <th className="p-2.5">ANALYST</th>
                <th className="p-2.5">ACTION</th>
                <th className="p-2.5">TARGET IP / ALERT ID</th>
                <th className="p-2.5">ANALYST SOURCE IP</th>
                <th className="p-2.5">REASON / JUSTIFICATION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00ff9d11]">
              {logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1a2332]/50 transition-colors">
                    <td className="p-2.5 font-bold text-white">#{log.id}</td>
                    <td className="p-2.5 text-[#00ff9daa] text-[11px] whitespace-nowrap">
                      {new Date(log.timestamp).toISOString().replace('T', ' ').substring(0, 19)}
                    </td>
                    <td className="p-2.5 font-bold text-[#00ff9d]">{log.userId}</td>
                    <td className="p-2.5">{getActionBadge(log.action)}</td>
                    <td className="p-2.5 font-bold text-[#ffa502]">
                      {log.targetIp || log.alertId || '—'}
                    </td>
                    <td className="p-2.5 text-[#00ff9daa] font-mono text-[11px]">{log.analystIp}</td>
                    <td className="p-2.5 text-white max-w-md truncate" title={log.reason}>
                      {log.reason}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#00ff9daa]">
                    No audit records found matching selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
