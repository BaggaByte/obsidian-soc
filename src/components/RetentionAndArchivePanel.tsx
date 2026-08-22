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
        showToast('Retention policy updated.', '💾');
        fetchData();
      }
    } catch (e) {
      showToast('Error updating retention policy', '❌');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTriggerArchive = async () => {
    setIsProcessing(true);
    try {
      const res = await apiFetch('/api/alerts/archive', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        showToast(`Archived ${data.archivedCount || 0} incidents to cold storage.`, '📦');
        fetchData();
      }
    } catch (e) {
      showToast('Error triggering alert archive', '❌');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-200">Data Lifecycle, Retention & Cold Storage Archive</h2>
        <p className="text-slate-400 text-xs">Tiered storage management for live telemetry downsampling and long-term regulatory compliance</p>
      </div>

      {/* Policy Controls Card */}
      <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-4">
        <div className="text-xs font-semibold text-slate-300">Retention Policy Configuration</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Hot Tier Retention (Days)</label>
            <input
              type="number"
              value={rawDays}
              onChange={(e) => setRawDays(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Cold Archive Destination</label>
            <select
              value={archiveTarget}
              onChange={(e) => setArchiveTarget(e.target.value as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="S3/MinIO">AWS S3 / MinIO Object Storage</option>
              <option value="GCS Bucket">Google Cloud Storage (GCS)</option>
              <option value="Local Storage">Local Encrypted Volume (/data/archive)</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleUpdatePolicy}
              disabled={isProcessing}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
            >
              Save Retention Policy
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
          <span className="text-slate-400 text-[11px]">Manual execution: Shift raw alerts older than threshold to cold tier.</span>
          <button
            type="button"
            onClick={handleTriggerArchive}
            disabled={isProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium transition-colors"
          >
            <Archive className="h-3.5 w-3.5 text-sky-400" /> Execute Archive Job Now
          </button>
        </div>
      </div>

      {/* Archive Explorer Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-slate-300 font-semibold">Cold Storage Alert Records ({archivedAlerts.length})</div>
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search archive..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded pl-8 pr-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px] font-semibold uppercase">
                <th className="p-2.5">Archived At</th>
                <th className="p-2.5">Original Event</th>
                <th className="p-2.5">Source IP</th>
                <th className="p-2.5">Destination</th>
                <th className="p-2.5">Severity</th>
                <th className="p-2.5">Storage Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {archivedAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No records in cold storage matching search.
                  </td>
                </tr>
              ) : (
                archivedAlerts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/40">
                    <td className="p-2.5 font-mono text-[11px] text-slate-400">
                      {new Date(a.archivedAt).toISOString().substring(0, 19).replace('T', ' ')}
                    </td>
                    <td className="p-2.5 font-medium text-slate-200">{a.eventType}</td>
                    <td className="p-2.5 font-mono text-sky-400">{a.sourceIp}</td>
                    <td className="p-2.5 font-mono text-slate-400">{a.destIp}</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                        {a.severity}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-400">{a.archiveTarget || 'S3/MinIO'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
