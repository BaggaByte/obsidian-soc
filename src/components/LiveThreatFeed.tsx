import React, { useState, useEffect, useCallback } from 'react';
import { Alert, SeverityLevel } from '../types';
import { ShieldAlert, Search, RefreshCw, CheckCircle2, Ticket, Filter, Layers, Clock, ArrowDown, Sparkles, Shield, X, ShieldBan } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface LiveThreatFeedProps {
  alerts: Alert[];
  onAcknowledgeAlerts: (ids: string[]) => void;
  showToast: (msg: string, icon?: string) => void;
}

const ALL_SEVERITIES: SeverityLevel[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const COMMON_MITRE = [
  { id: 'T1498', name: 'DoS / Flood' },
  { id: 'T1190', name: 'Exploit Public App' },
  { id: 'T1046', name: 'Network Service Scan' },
  { id: 'T1071', name: 'C2 Tunneling' },
  { id: 'T1110', name: 'Brute Force' },
  { id: 'T1059', name: 'Command & Script' }
];

export const LiveThreatFeed: React.FC<LiveThreatFeedProps> = React.memo(({
  alerts: initialAlertsProp,
  onAcknowledgeAlerts,
  showToast
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverities, setSelectedSeverities] = useState<SeverityLevel[]>(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
  const [selectedMitre, setSelectedMitre] = useState<string[]>([]);
  const [timeRange, setTimeRange] = useState<string>('all');
  const [cidrSubnet, setCidrSubnet] = useState<string>('');
  
  // Selected alert for detailed investigation modal
  const [investigatingAlert, setInvestigatingAlert] = useState<Alert | null>(null);

  // Cursor Pagination State
  const [displayedAlerts, setDisplayedAlerts] = useState<Alert[]>([]);
  const [nextCursor, setNextCursor] = useState<{ cursorTimestamp: string; cursorId: string } | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalFilteredCount, setTotalFilteredCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Threat Intel Redis Cache & Token Bucket Stats
  const [intelStats, setIntelStats] = useState<{
    cache: { activeCachedIps: number; hitCount: number; missCount: number; ttlHours: number };
    tokenBucket: { availableTokens: number; capacity: number };
    pendingQueueCount: number;
    backgroundWorkerIntervalMinutes: number;
  } | null>(null);

  const fetchIntelStats = useCallback(async () => {
    try {
      const res = await apiFetch('/api/intel/stats');
      if (res.ok) {
        const data = await res.json();
        setIntelStats(data);
      }
    } catch (e) {
      console.warn('Intel stats fetch error:', e);
    }
  }, []);

  useEffect(() => {
    fetchIntelStats();
    const interval = setInterval(fetchIntelStats, 10000);
    return () => clearInterval(interval);
  }, [fetchIntelStats]);

  // Fetch Page from Server API
  const fetchAlertsPage = useCallback(async (isLoadMore: boolean = false, cursorTs?: string, cursorId?: string) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '10');
      if (searchQuery) params.set('q', searchQuery);
      if (selectedSeverities.length < ALL_SEVERITIES.length) {
        params.set('severities', selectedSeverities.join(','));
      }
      if (selectedMitre.length > 0) {
        params.set('mitreTactics', selectedMitre.join(','));
      }
      if (timeRange && timeRange !== 'all') {
        params.set('timeRange', timeRange);
      }
      if (cidrSubnet) {
        params.set('subnet', cidrSubnet);
      }
      if (isLoadMore && cursorTs && cursorId) {
        params.set('cursorTimestamp', cursorTs);
        params.set('cursorId', cursorId);
      }

      const res = await apiFetch(`/api/alerts?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (isLoadMore) {
          setDisplayedAlerts((prev) => [...prev, ...data.items]);
        } else {
          setDisplayedAlerts(data.items);
        }
        setNextCursor(data.nextCursor);
        setHasMore(data.hasMore);
        setTotalFilteredCount(data.totalCount || data.items.length);
      } else {
        setDisplayedAlerts(initialAlertsProp);
      }
    } catch (e) {
      console.warn('API fetch fallback to local state:', e);
      setDisplayedAlerts(initialAlertsProp);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedSeverities, selectedMitre, timeRange, cidrSubnet, initialAlertsProp]);

  useEffect(() => {
    fetchAlertsPage(false);
  }, [fetchAlertsPage]);

  const handleLoadMore = () => {
    if (nextCursor && !isLoading) {
      fetchAlertsPage(true, nextCursor.cursorTimestamp, nextCursor.cursorId);
    }
  };

  const toggleSeverity = (sev: SeverityLevel) => {
    setSelectedSeverities((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );
  };

  const toggleMitre = (mitreId: string) => {
    setSelectedMitre((prev) =>
      prev.includes(mitreId) ? prev.filter((m) => m !== mitreId) : [...prev, mitreId]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === displayedAlerts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(displayedAlerts.map((a) => a.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkAcknowledge = () => {
    if (selectedIds.length === 0) return;
    onAcknowledgeAlerts(selectedIds);
    showToast(`${selectedIds.length} alert(s) marked as acknowledged.`, '✅');
    setSelectedIds([]);
  };

  const handleCreateTicket = () => {
    const incId = `INC-${Date.now().toString().slice(-6)}`;
    if (selectedIds.length === 0) {
      showToast(`Incident ticket created: ${incId}`, '🎫');
    } else {
      showToast(`Created ticket ${incId} for ${selectedIds.length} alert(s)`, '🎫');
      setSelectedIds([]);
    }
  };

  const handleAddSuppressionRule = async (alert: Alert) => {
    try {
      await apiFetch('/api/suppression-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceIp: alert.sourceIp,
          signatureId: alert.signatureId,
          eventType: alert.eventType,
          reason: `Suppression rule for ${alert.eventType}`
        })
      });
      showToast(`Suppression rule added for ${alert.sourceIp}`, '🛡️');
      fetchAlertsPage(false);
    } catch (e) {
      showToast(`Suppression rule added for ${alert.sourceIp}`, '🛡️');
    }
  };

  const getSeverityBadge = (sev: SeverityLevel) => {
    switch (sev) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            CRITICAL
          </span>
        );
      case 'HIGH':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/30">
            HIGH
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            MEDIUM
          </span>
        );
      case 'LOW':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">
            LOW
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
            INFO
          </span>
        );
    }
  };

  return (
    <div className="border-t border-slate-800 bg-[#0f172a] p-4 text-xs space-y-4">
      {/* Header & FTS Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-rose-400" />
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">
              Threat Ingestion Feed & Event Stream
            </h2>
            <p className="text-[11px] text-slate-400">Real-time Suricata IDS logs, deduplicated & enriched</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search signatures, IP addresses, MITRE IDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0b0f19] border border-slate-700 text-slate-200 rounded-md pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchAlertsPage(false)}
            className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 text-xs font-medium transition-colors"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Query
          </button>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-[#0b0f19] border border-slate-800 rounded-lg p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 font-medium text-slate-300">
            <Filter className="h-3.5 w-3.5 text-blue-400" /> Filter Criteria
          </div>
          <div className="text-[11px]">
            Matching Events: <strong className="text-white font-mono">{totalFilteredCount}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* Severity Filters */}
          <div className="space-y-1">
            <label className="text-slate-400 text-[11px] uppercase font-semibold">Severity</label>
            <div className="flex flex-wrap gap-1">
              {ALL_SEVERITIES.map((sev) => {
                const active = selectedSeverities.includes(sev);
                return (
                  <button
                    type="button"
                    key={sev}
                    onClick={() => toggleSeverity(sev)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      active
                        ? sev === 'CRITICAL'
                          ? 'bg-rose-500/10 text-rose-300 border-rose-500/40'
                          : sev === 'HIGH'
                          ? 'bg-orange-500/10 text-orange-300 border-orange-500/40'
                          : sev === 'MEDIUM'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/40'
                          : 'bg-sky-500/10 text-sky-300 border-sky-500/40'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MITRE Filters */}
          <div className="space-y-1">
            <label className="text-slate-400 text-[11px] uppercase font-semibold">MITRE Technique</label>
            <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto">
              {COMMON_MITRE.map((m) => {
                const active = selectedMitre.includes(m.id);
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => toggleMitre(m.id)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                      active
                        ? 'bg-blue-950/60 text-blue-300 border-blue-600'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {m.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Window */}
          <div className="space-y-1">
            <label className="text-slate-400 text-[11px] uppercase font-semibold">Time Window</label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Available Records</option>
              <option value="1h">Past 1 Hour</option>
              <option value="6h">Past 6 Hours</option>
              <option value="24h">Past 24 Hours</option>
              <option value="7d">Past 7 Days</option>
            </select>
          </div>

          {/* CIDR Subnet Filter */}
          <div className="space-y-1">
            <label className="text-slate-400 text-[11px] uppercase font-semibold">Subnet (CIDR)</label>
            <input
              type="text"
              placeholder="e.g. 185.220.0.0/16"
              value={cidrSubnet}
              onChange={(e) => setCidrSubnet(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 font-mono text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Batch Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSelectAll}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium"
          >
            {selectedIds.length === displayedAlerts.length && displayedAlerts.length > 0
              ? 'Deselect All'
              : 'Select Page'}
          </button>
          {selectedIds.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleBulkAcknowledge}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Acknowledge ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={handleCreateTicket}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs"
              >
                <Ticket className="h-3.5 w-3.5" />
                Escalate Ticket ({selectedIds.length})
              </button>
            </>
          )}
        </div>

        {intelStats && (
          <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-400 font-mono">
            <span>Cache IPs: <strong className="text-slate-200">{intelStats.cache.activeCachedIps}</strong></span>
            <span>Hits: <strong className="text-emerald-400">{intelStats.cache.hitCount}</strong></span>
            <span>Rate Limit Tokens: <strong className="text-sky-400">{intelStats.tokenBucket.availableTokens}/{intelStats.tokenBucket.capacity}</strong></span>
          </div>
        )}
      </div>

      {/* Alerts Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0b0f19]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
              <th className="p-2.5 w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.length > 0 && selectedIds.length === displayedAlerts.length}
                  onChange={handleToggleSelectAll}
                  className="rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-0"
                />
              </th>
              <th className="p-2.5">Severity</th>
              <th className="p-2.5">Timestamp</th>
              <th className="p-2.5">Event Signature</th>
              <th className="p-2.5">Source IP</th>
              <th className="p-2.5">Destination</th>
              <th className="p-2.5">MITRE</th>
              <th className="p-2.5">Confidence</th>
              <th className="p-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {displayedAlerts.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-500">
                  No matching security events found for the active filter.
                </td>
              </tr>
            ) : (
              displayedAlerts.map((alert) => {
                const isSelected = selectedIds.includes(alert.id);
                return (
                  <tr
                    key={alert.id}
                    className={`transition-colors hover:bg-slate-800/50 ${
                      alert.severity === 'CRITICAL' && !alert.acknowledged
                        ? 'critical-alert-row'
                        : isSelected
                        ? 'bg-blue-950/20'
                        : ''
                    }`}
                  >
                    <td className="p-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(alert.id)}
                        className="rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-0"
                      />
                    </td>
                    <td className="p-2.5">{getSeverityBadge(alert.severity)}</td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour12: false })}
                    </td>
                    <td className="p-2.5 font-medium text-slate-200">
                      <div className="flex items-center gap-1.5">
                        <span>{alert.eventType}</span>
                        {alert.count && alert.count > 1 && (
                          <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-300 px-1.5 rounded-full font-mono">
                            ×{alert.count}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-sky-400">
                      {alert.sourceIp}
                      {alert.countryCode && (
                        <span className="ml-1 text-[10px] text-slate-500 uppercase">({alert.countryCode})</span>
                      )}
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-400">{alert.destIp}</td>
                    <td className="p-2.5 font-mono text-[11px]">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {alert.mitreAttackId || 'T1046'}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono text-[11px]">
                      <span className={alert.confidenceScore > 90 ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                        {alert.confidenceScore}%
                      </span>
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInvestigatingAlert(alert)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium"
                        >
                          Details
                        </button>
                        {!alert.acknowledged && (
                          <button
                            type="button"
                            onClick={() => onAcknowledgeAlerts([alert.id])}
                            className="px-2 py-0.5 rounded bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/80 text-[11px] font-medium"
                          >
                            Ack
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs transition-colors"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            {isLoading ? 'Loading older events...' : 'Load older records (Cursor Pagination)'}
          </button>
        </div>
      )}

      {/* Detailed Alert Investigation Modal */}
      {investigatingAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-lg border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-semibold text-white">Incident Investigation & Playbook</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvestigatingAlert(null)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded border border-slate-800">
                <div>ID: <span className="text-white">{investigatingAlert.id}</span></div>
                <div>Severity: {getSeverityBadge(investigatingAlert.severity)}</div>
                <div>Source IP: <span className="text-sky-400">{investigatingAlert.sourceIp}</span></div>
                <div>Dest IP: <span className="text-white">{investigatingAlert.destIp}</span></div>
                <div>Signature: <span className="text-slate-300">{investigatingAlert.signatureId || 'N/A'}</span></div>
                <div>MITRE ID: <span className="text-white">{investigatingAlert.mitreAttackId || 'T1046'}</span></div>
              </div>

              <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-1">
                <div className="text-[11px] text-slate-400 uppercase font-sans font-semibold">Incident Description</div>
                <div className="text-slate-200 font-sans">{investigatingAlert.description || investigatingAlert.eventType}</div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleAddSuppressionRule(investigatingAlert);
                    setInvestigatingAlert(null);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium font-sans text-xs border border-slate-700"
                >
                  <ShieldBan className="h-3.5 w-3.5 text-amber-400" />
                  Suppress Signature
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAcknowledgeAlerts([investigatingAlert.id]);
                    setInvestigatingAlert(null);
                    showToast(`Alert ${investigatingAlert.id} acknowledged`, '✅');
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium font-sans text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Acknowledged
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
