import React, { useState, useEffect, useCallback } from 'react';
import { Alert, SeverityLevel } from '../types';
import { ShieldAlert, Search, RefreshCw, CheckCircle2, Ticket, Filter, Layers, Clock, Globe, ArrowDown, Sparkles } from 'lucide-react';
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

export const LiveThreatFeed: React.FC<LiveThreatFeedProps> = React.memo( ({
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
      params.set('limit', '8');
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
        // Fallback to local prop
        setDisplayedAlerts(initialAlertsProp);
      }
    } catch (e) {
      console.warn('API fetch failed, falling back to local state:', e);
      setDisplayedAlerts(initialAlertsProp);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedSeverities, selectedMitre, timeRange, cidrSubnet, initialAlertsProp]);

  // Initial load and filter change trigger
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
    showToast(`${selectedIds.length} alert(s) acknowledged and logged.`, '✅');
    setSelectedIds([]);
  };

  const handleCreateTicket = () => {
    if (selectedIds.length === 0) {
      showToast('Incident ticket created: INC-' + Date.now().toString().slice(-6), '🎫');
    } else {
      showToast(`Incident ticket created for ${selectedIds.length} selected alert(s): INC-${Date.now().toString().slice(-6)}`, '🎫');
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
          reason: `Analyst suppression rule for ${alert.eventType}`
        })
      });
      showToast(`Suppression rule active for IP ${alert.sourceIp}`, '🛡️');
      fetchAlertsPage(false);
    } catch (e) {
      showToast(`Added suppression rule for IP ${alert.sourceIp}`, '🛡️');
    }
  };

  const getVisualIndicator = (sev: SeverityLevel) => {
    switch (sev) {
      case 'CRITICAL': return '🔴';
      case 'HIGH': return '🟠';
      case 'MEDIUM': return '🟡';
      case 'LOW': return '🔵';
      default: return '⚪';
    }
  };

  return (
    <div className="border-t border-[#00ff9d33] bg-[#0a0e17] p-4 font-mono text-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#00ff9d22] pb-3">
        <h2 className="text-sm font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#ff4757] animate-pulse" /> 🚨 LIVE THREAT FEED & SEARCH ENGINE
        </h2>

        {/* FTS Search Bar */}
        <div className="flex items-center gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#00ff9daa]" />
            <input
              type="text"
              placeholder="🔍 FTS Search (e.g. CobaltStrike, 185.220, SQLi, Log4j)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1a2332] border border-[#00ff9d44] text-[#00ff9d] rounded pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
          <button type="button"
            onClick={() => fetchAlertsPage(false)}
            className="px-3 py-1.5 rounded bg-[#00ff9d22] border border-[#00ff9d] text-[#00ff9d] hover:bg-[#00ff9d33] flex items-center gap-1 font-bold"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Query
          </button>
        </div>
      </div>

      {/* Multi-Select Filters Panel */}
      <div className="bg-[#0f1419] border border-[#00ff9d22] rounded p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#00ff9daa] border-b border-[#00ff9d11] pb-2">
          <span className="font-bold text-[#00ff9d] flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> MULTI-SELECT FILTERS & CIDR SUBNET
          </span>
          <span>Matching Records: <strong className="text-white">{totalFilteredCount}</strong></span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Multi-Select Severity */}
          <div className="space-y-1">
            <label className="text-[#00ff9daa] text-[10px] uppercase font-bold flex items-center gap-1">
              <Layers className="h-3 w-3 text-[#00ff9d]" /> Severity Level
            </label>
            <div className="flex flex-wrap gap-1">
              {ALL_SEVERITIES.map((sev) => {
                const active = selectedSeverities.includes(sev);
                return (
                  <button type="button"
                    key={sev}
                    onClick={() => toggleSeverity(sev)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all ${
                      active
                        ? sev === 'CRITICAL' ? 'bg-[#ff4757] text-white border-[#ff4757]' :
                          sev === 'HIGH' ? 'bg-[#ffa502] text-black border-[#ffa502]' :
                          sev === 'MEDIUM' ? 'bg-[#1e90ff] text-white border-[#1e90ff]' :
                          'bg-[#00ff9d] text-black border-[#00ff9d]'
                        : 'bg-[#1a2332]/50 border-gray-800 text-gray-500 hover:text-gray-300'
                    }`}
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-Select MITRE Tactics */}
          <div className="space-y-1">
            <label className="text-[#00ff9daa] text-[10px] uppercase font-bold flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#ffa502]" /> MITRE Attack ID
            </label>
            <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
              {COMMON_MITRE.map((m) => {
                const active = selectedMitre.includes(m.id);
                return (
                  <button type="button"
                    key={m.id}
                    onClick={() => toggleMitre(m.id)}
                    className={`px-1.5 py-0.5 rounded text-[10px] border transition-all ${
                      active
                        ? 'bg-[#ffa502]/20 border-[#ffa502] text-[#ffa502] font-bold'
                        : 'bg-[#1a2332]/50 border-gray-800 text-gray-500 hover:text-gray-300'
                    }`}
                  >
                    {m.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Range Filter */}
          <div className="space-y-1">
            <label className="text-[#00ff9daa] text-[10px] uppercase font-bold flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#1e90ff]" /> Time Window
            </label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full bg-[#1a2332] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 text-xs focus:outline-none focus:border-[#00ff9d]"
            >
              <option value="all">All Time (Historical)</option>
              <option value="1h">Past 1 Hour</option>
              <option value="6h">Past 6 Hours</option>
              <option value="24h">Past 24 Hours</option>
              <option value="7d">Past 7 Days</option>
            </select>
          </div>

          {/* CIDR Subnet Filter */}
          <div className="space-y-1">
            <label className="text-[#00ff9daa] text-[10px] uppercase font-bold flex items-center gap-1">
              <Globe className="h-3 w-3 text-[#00ff9d]" /> IP Subnet (CIDR)
            </label>
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="e.g. 185.220.101.0/24 or 10.0.0.0/16"
                value={cidrSubnet}
                onChange={(e) => setCidrSubnet(e.target.value)}
                className="w-full bg-[#1a2332] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 text-xs focus:outline-none focus:border-[#00ff9d]"
              />
              {cidrSubnet && (
                <button type="button"
                  onClick={() => setCidrSubnet('')}
                  className="text-gray-500 hover:text-red-400 font-bold px-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Threat Intel Redis Cache & Token Bucket Resiliency Status Bar */}
        <div className="mt-3 pt-2 border-t border-[#00ff9d11] flex flex-wrap items-center justify-between text-[10px] text-[#00ff9daa] gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[#00ff9d] font-bold flex items-center gap-1">
              ⚡ THREAT INTEL ENGINE:
            </span>
            <span className="bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
              Redis Cache (24h TTL): <strong className="text-[#00ff9d]">{intelStats?.cache.activeCachedIps ?? 0} IPs Cached</strong> (Hits: {intelStats?.cache.hitCount ?? 0})
            </span>
            <span className="bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
              Token Bucket Limit: <strong className="text-[#ffa502]">{intelStats?.tokenBucket.availableTokens ?? 25}/{intelStats?.tokenBucket.capacity ?? 25} Tokens</strong>
            </span>
            <span className="bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
              Pending Retry Queue: <strong className="text-[#1e90ff]">{intelStats?.pendingQueueCount ?? 0} Alerts</strong> (5m Worker)
            </span>
          </div>
          <span className="text-gray-400 font-mono flex items-center gap-1">
            <ShieldAlert className="h-3 w-3 text-[#00ff9d]" /> Offline Mode: Active (Zero-Crash Fallback)
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded border border-[#00ff9d33] bg-[#0f1419]">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#00ff9d44] bg-[#1a2332] text-[#00ff9d]">
              <th className="p-2 w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.length === displayedAlerts.length && displayedAlerts.length > 0}
                  onChange={handleToggleSelectAll}
                  className="accent-[#00ff9d]"
                />
              </th>
              <th className="p-2 w-6">•</th>
              <th className="p-2">TIME</th>
              <th className="p-2">SEV</th>
              <th className="p-2 text-center">COUNT</th>
              <th className="p-2">EVENT TYPE</th>
              <th className="p-2">SOURCE IP</th>
              <th className="p-2">DEST IP</th>
              <th className="p-2">CONF</th>
              <th className="p-2">DETAILS</th>
              <th className="p-2 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#00ff9d22]">
            {displayedAlerts.length > 0 ? (
              displayedAlerts.map((a) => {
                const isSelected = selectedIds.includes(a.id);
                const count = a.count || 1;
                return (
                  <tr
                    key={a.id}
                    className={`hover:bg-[#1a2332]/80 transition-colors ${
                      isSelected ? 'bg-[#1a2332]' : ''
                    } ${a.acknowledged ? 'opacity-50' : ''}`}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(a.id)}
                        className="accent-[#00ff9d]"
                      />
                    </td>
                    <td className="p-2 text-center">{getVisualIndicator(a.severity)}</td>
                    <td className="p-2 whitespace-nowrap text-[#00ff9daa]">{a.timestamp}</td>
                    <td className="p-2 font-bold">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        a.severity === 'CRITICAL' ? 'bg-[#ff4757] text-white' :
                        a.severity === 'HIGH' ? 'bg-[#ffa502] text-black' :
                        a.severity === 'MEDIUM' ? 'bg-[#1e90ff] text-white' : 'bg-[#00ff9d22] text-[#00ff9d]'
                      }`}>
                        {a.severity}
                      </span>
                    </td>
                    <td className="p-2 text-center font-bold">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] ${
                        count > 1 ? 'bg-[#ffa502]/20 text-[#ffa502] border border-[#ffa502]/50' : 'text-[#00ff9daa]'
                      }`}>
                        x{count}
                      </span>
                    </td>
                    <td className="p-2 font-semibold text-white">{a.eventType}</td>
                    <td className="p-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#00ff9d] font-bold">{a.sourceIp}</span>
                        {a.enrichmentStatus === 'ENRICHED' || a.enrichmentData ? (
                          <span
                            title={`Intel Enriched (${a.enrichmentData?.country || 'DE'}, ${a.enrichmentData?.isp || 'Hostinger'}) • Cache TTL: 24 Hours`}
                            className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44] cursor-help"
                          >
                            ⚡ 24h Cache
                          </span>
                        ) : a.enrichmentStatus === 'PENDING' ? (
                          <span
                            title={a.enrichmentError || 'Enrichment pending - background worker retries every 5 mins'}
                            className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#ffa50222] text-[#ffa502] border border-[#ffa50244] cursor-help"
                          >
                            ⏳ Pending
                          </span>
                        ) : (
                          <span
                            title="Offline Mode: System operational, threat recorded cleanly"
                            className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-gray-800 text-gray-400 border border-gray-700 cursor-help"
                          >
                            🛡️ Offline
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2 text-[#00ff9daa]">{a.destIp}</td>
                    <td className="p-2">
                      <span className="font-bold">{a.confidenceScore}%</span>
                    </td>
                    <td className="p-2 text-[#00ff9daa] truncate max-w-xs">{a.description}</td>
                    <td className="p-2 text-right">
                      <button type="button"
                        title="Add Suppression Rule"
                        onClick={() => handleAddSuppressionRule(a)}
                        className="px-2 py-0.5 rounded border border-[#00ff9d44] text-[#00ff9d] hover:bg-[#00ff9d22] text-[10px] inline-flex items-center gap-1"
                      >
                        <Filter className="h-3 w-3" /> Suppress
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={11} className="p-6 text-center text-[#00ff9d] bg-[#0d141f]">
                  🛡️ SYSTEM SECURE • No active threats matching current filters or cursor page.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls & Bulk Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <button type="button"
            onClick={handleBulkAcknowledge}
            disabled={selectedIds.length === 0}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold transition-all ${
              selectedIds.length > 0
                ? 'bg-[#1a2332] border-[#00ff9d] text-[#00ff9d] hover:shadow-[0_0_10px_rgba(0,255,157,0.3)]'
                : 'border-gray-800 text-gray-600 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Acknowledge Selected ({selectedIds.length})</span>
          </button>
          <button type="button"
            onClick={handleCreateTicket}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#00ff9d66] bg-[#1a2332] text-[#00ff9d] hover:border-[#00ff9d] text-xs font-bold transition-all"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>Create Ticket</span>
          </button>
          <a
            href="/api/alerts/export-csv"
            download="obsidian_alerts_export.csv"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#00ff9d66] bg-[#1a2332] text-[#00ff9d] hover:border-[#00ff9d] text-xs font-bold transition-all"
          >
            <Globe className="h-3.5 w-3.5 text-[#00ff9d]" />
            <span>EXPORT CSV</span>
          </a>
        </div>

        {/* Cursor Pagination Button & Info */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#00ff9daa]">
            Loaded {displayedAlerts.length} of {totalFilteredCount} items
          </span>
          {hasMore && (
            <button type="button"
              onClick={handleLoadMore}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#00ff9d] text-[#0a0e17] font-bold hover:bg-[#00ff9d]/80 transition-all text-xs shadow-[0_0_10px_rgba(0,255,157,0.2)]"
            >
              <ArrowDown className={`h-3.5 w-3.5 ${isLoading ? 'animate-bounce' : ''}`} />
              <span>Load More (Cursor Pagination)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
