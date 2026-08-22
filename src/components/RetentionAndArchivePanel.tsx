import React, { useState, useEffect } from 'react';
import { ArchivedAlert, MetricsRetentionPolicy } from '../types';
import { Database, HardDrive, ShieldCheck, Search, Archive, Lock, Trash2, ArrowRight, RefreshCw, Layers } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface RetentionAndArchivePanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const RetentionAndArchivePanel: React.FC<RetentionAndArchivePanelProps> = ({ showToast }) => {
  const [retentionStats, setRetentionStats] = useState<any>(null);
  const [archivedAlerts, setArchivedAlerts] = useState<ArchivedAlert[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Policy Form State
  const [rawDays, setRawDays] = useState<number>(7);
  const [archiveTarget, setArchiveTarget] = useState<'S3/MinIO' | 'Local Storage' | 'GCS Bucket'>('S3/MinIO');
  const [autoDrop, setAutoDrop] = useState<boolean>(true);

  const fetchData = async () => {
    try {
      const [resRet, resArch] = await Promise.all([
        apiFetch('/api/metrics/retention'),
        apiFetch(`/api/alerts/archive?q=${encodeURIComponent(searchQuery)}`)
      ]);

      if (resRet.ok) {
        const data = await resRet.json();
        setRetentionStats(data);
        if (data.policy) {
          setRawDays(data.policy.rawRetentionDays || 7);
          setArchiveTarget(data.policy.archiveTarget || 'S3/MinIO');
          setAutoDrop(data.policy.autoDropExpired ?? true);
        }
      }

      if (resArch.ok) {
        setArchivedAlerts(await resArch.json());
      }
    } catch (e) {
      console.error('Failed to fetch retention and archive data:', e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchQuery]);

  const handleUpdatePolicy = async () => {
    setIsProcessing(true);
    try {
      const res = await apiFetch('/api/metrics/retention', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawRetentionDays: rawDays,
          archiveTarget,
          autoDropExpired: autoDrop
        })
      });
      if (res.ok) {
        showToast('InfluxDB retention policy updated!', '💾');
        fetchData();
      }
    } catch (e) {
      showToast('Error updating retention policy', '❌');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRunArchiveNow = async () => {
    setIsProcessing(true);
    try {
      const res = await apiFetch('/api/alerts/archive-now', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        showToast(`Archived ${data.archivedCount} alerts older than 90 days.`, '📦');
        fetchData();
      }
    } catch (e) {
      showToast('Error running alert archive job', '❌');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnonymizeGdpr = async () => {
    setIsProcessing(true);
    try {
      const res = await apiFetch('/api/alerts/anonymize-gdpr', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        showToast(`GDPR PII Anonymization complete! ${data.anonymizedCount} IP addresses hashed with SHA-256.`, '🔒');
        fetchData();
      }
    } catch (e) {
      showToast('Error executing GDPR anonymization', '❌');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* 1. InfluxDB Retention Policy & Downsampling Dashboard */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-4 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#00ff9d33] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
              <Database className="h-4 w-4 text-[#00ff9d]" /> INFLUXDB METRICS RETENTION & DOWNSAMPLING
            </h2>
            <p className="text-[11px] text-[#00ff9daa] mt-0.5">
              Automated high-frequency telemetry downsampling tier: 7 days raw (2s resolution) → 30 days downsampled (1min avg) → 1 year downsampled (1h avg).
            </p>
          </div>
          <button type="button"
            onClick={handleUpdatePolicy}
            disabled={isProcessing}
            className="flex items-center gap-1.5 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all"
          >
            <HardDrive className="h-4 w-4" /> SAVE RETENTION POLICY
          </button>
        </div>

        {/* Tier Visual Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 rounded border border-[#00ff9d44] bg-[#0f1419] space-y-1.5">
            <div className="text-[#00ff9d] font-bold text-xs uppercase flex items-center justify-between">
              <span>TIER 1: RAW TELEMETRY</span>
              <span className="text-[10px] bg-[#00ff9d22] px-1.5 py-0.5 rounded border border-[#00ff9d44]">2s Resolution</span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">7 Days Retention (~302k datapoints/node)</div>
            <div className="text-white font-mono text-[11px] pt-1 border-t border-[#00ff9d22]">
              Est. Size: <span className="text-[#00ff9d] font-bold">112 MB</span>
            </div>
          </div>

          <div className="p-3 rounded border border-[#1e90ff44] bg-[#0f1419] space-y-1.5">
            <div className="text-[#1e90ff] font-bold text-xs uppercase flex items-center justify-between">
              <span>TIER 2: DOWNSAMPLED (30D)</span>
              <span className="text-[10px] bg-[#1e90ff22] px-1.5 py-0.5 rounded border border-[#1e90ff44]">1min Avg</span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">30 Days Retention (~43.2k datapoints)</div>
            <div className="text-white font-mono text-[11px] pt-1 border-t border-[#1e90ff22]">
              Est. Size: <span className="text-[#1e90ff] font-bold">28.4 MB</span>
            </div>
          </div>

          <div className="p-3 rounded border border-[#eccc6844] bg-[#0f1419] space-y-1.5">
            <div className="text-[#eccc68] font-bold text-xs uppercase flex items-center justify-between">
              <span>TIER 3: ARCHIVE (1 YEAR)</span>
              <span className="text-[10px] bg-[#eccc6822] px-1.5 py-0.5 rounded border border-[#eccc6844]">1h Avg</span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">365 Days Retention (~8.7k datapoints)</div>
            <div className="text-white font-mono text-[11px] pt-1 border-t border-[#eccc6822]">
              Est. Size: <span className="text-[#eccc68] font-bold">8.1 MB</span>
            </div>
          </div>
        </div>

        {/* Policy Configuration Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-[#00ff9daa] mb-1">Raw Retention Period (Days)</label>
            <input
              type="number"
              min="1"
              max="30"
              value={rawDays}
              onChange={(e) => setRawDays(Number(e.target.value))}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
          <div>
            <label className="block text-[#00ff9daa] mb-1">Archive Target Location</label>
            <select
              value={archiveTarget}
              onChange={(e) => setArchiveTarget(e.target.value as any)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            >
              <option value="S3/MinIO">S3 / MinIO Object Storage</option>
              <option value="GCS Bucket">Google Cloud Storage (GCS)</option>
              <option value="Local Storage">Local Compressed Parquet Files</option>
            </select>
          </div>
          <div className="flex items-center justify-between pt-5">
            <div>
              <span className="font-bold text-[#00ff9d] block">Auto-Drop Expired Metrics</span>
              <span className="text-[10px] text-[#00ff9daa]">Purge metrics past 1-year window</span>
            </div>
            <button type="button"
              onClick={() => setAutoDrop(!autoDrop)}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                autoDrop ? 'bg-[#00ff9d]' : 'bg-[#0a0e17] border border-[#00ff9d33]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#0d1117] transition-transform ${
                  autoDrop ? 'transform translate-x-5' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Alert Archiving & GDPR Anonymization Engine */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#00ff9d33] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
              <Archive className="h-4 w-4 text-[#00ff9d]" /> ALERT ARCHIVING & GDPR COMPLIANCE
            </h2>
            <p className="text-[11px] text-[#00ff9daa] mt-0.5">
              Alerts older than 90 days move to compressed archive store. GDPR policy mandates IP address anonymization (SHA-256 hashing) after 90 days.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button"
              onClick={handleRunArchiveNow}
              disabled={isProcessing}
              className="flex items-center gap-1.5 bg-[#1a2332] border border-[#00ff9d66] hover:border-[#00ff9d] text-[#00ff9d] px-3 py-1.5 rounded font-bold transition-all text-xs"
            >
              <Archive className="h-3.5 w-3.5" /> ARCHIVE &gt;90d ALERTS NOW
            </button>
            <button type="button"
              onClick={handleAnonymizeGdpr}
              disabled={isProcessing}
              className="flex items-center gap-1.5 bg-[#2ed57322] border border-[#2ed573] text-[#2ed573] hover:bg-[#2ed57344] px-3 py-1.5 rounded font-bold transition-all text-xs"
            >
              <Lock className="h-3.5 w-3.5" /> ANONYMIZE PII (GDPR SHA-256)
            </button>
          </div>
        </div>

        {/* Search Archived Alerts */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#00ff9daa]" />
          <input
            type="text"
            placeholder="Search archived alerts by keyword, event type, or IP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#0a0e17] border border-[#00ff9d33] rounded text-[#00ff9d] placeholder-[#00ff9d66] focus:outline-none focus:border-[#00ff9d]"
          />
        </div>

        {/* Archived Alerts Table */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] overflow-hidden">
          <div className="bg-[#1a2332] p-3 border-b border-[#00ff9d33] flex items-center justify-between font-bold text-[#00ff9d]">
            <span>ARCHIVED ALERTS STORE ({archivedAlerts.length})</span>
            <span className="text-[10px] text-[#00ff9daa]">Searchable via API & Archive View • Separated from Main Live Feed</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#00ff9d33] bg-[#1a2332]/40 text-[#00ff9d]">
                  <th className="p-2.5">ARCHIVE ID</th>
                  <th className="p-2.5">TIMESTAMP</th>
                  <th className="p-2.5">SEVERITY</th>
                  <th className="p-2.5">EVENT TYPE</th>
                  <th className="p-2.5">SOURCE IP</th>
                  <th className="p-2.5">DEST IP</th>
                  <th className="p-2.5">GDPR STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff9d11]">
                {archivedAlerts.length > 0 ? (
                  archivedAlerts.map((a) => (
                    <tr key={a.id} className="hover:bg-[#1a2332]/50 transition-colors">
                      <td className="p-2.5 font-bold text-white">{a.id}</td>
                      <td className="p-2.5 text-[#00ff9daa] text-[11px]">
                        {new Date(a.timestamp).toISOString().replace('T', ' ').substring(0, 19)}
                      </td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 text-[10px] rounded font-bold border ${
                          a.severity === 'CRITICAL' ? 'bg-[#ff475722] text-[#ff4757] border-[#ff475744]' : 'bg-[#ffa50222] text-[#ffa502] border-[#ffa50244]'
                        }`}>
                          {a.severity}
                        </span>
                      </td>
                      <td className="p-2.5 font-bold text-white max-w-xs truncate">{a.eventType}</td>
                      <td className="p-2.5 font-mono text-[#00ff9d]">{a.sourceIp}</td>
                      <td className="p-2.5 font-mono text-[#00ff9daa]">{a.destIp}</td>
                      <td className="p-2.5">
                        {a.anonymized ? (
                          <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#2ed57322] text-[#2ed573] border border-[#2ed57344] flex items-center gap-1 w-fit">
                            🔒 SHA-256 Hashed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#ffa50222] text-[#ffa502] border border-[#ffa50244] flex items-center gap-1 w-fit">
                            ⚠️ Plaintext PII
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#00ff9daa]">
                      No archived alert records found. Live alerts older than 90 days automatically populate this archive.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
