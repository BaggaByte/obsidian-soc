import React, { useState, useEffect } from 'react';
import { SystemHealthStatus } from '../types';
import { Activity, Database, Cpu, HardDrive, ShieldAlert, CheckCircle2, AlertTriangle, Clock, RefreshCw, Terminal, Server } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface SelfMonitoringPanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const SelfMonitoringPanel: React.FC<SelfMonitoringPanelProps> = ({ showToast }) => {
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchHealth = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch('/health');
      if (res.ok) {
        setHealth(await res.json());
      }
    } catch (e) {
      console.error('Failed to fetch health endpoint:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  if (!health) {
    return (
      <div className="p-8 text-center font-mono text-xs text-[#00ff9daa]">
        Loading OBSIDIAN Self-Monitoring & Dependency Diagnostics...
      </div>
    );
  }

  const { dependencies, deadMansSwitch, resources } = health;

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* 1. System Health Status Header */}
      <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#00ff9d]" /> OBSIDIAN PLATFORM HEALTH & SELF-MONITORING (/health)
            </h2>
            <span
              className={`px-2.5 py-0.5 text-[10px] font-bold rounded border ${
                health.status === 'HEALTHY'
                  ? 'bg-[#00ff9d22] text-[#00ff9d] border-[#00ff9d44]'
                  : 'bg-[#ff475722] text-[#ff4757] border-[#ff475744]'
              }`}
            >
              ● {health.status}
            </span>
          </div>
          <p className="text-[11px] text-[#00ff9daa] mt-0.5">
            Real-time status of backend dependencies, Dead Man's Switch, and internal memory/disk limits ("eating its own dog food"). Uptime: {Math.floor(health.uptimeSeconds / 60)} minutes.
          </p>
        </div>
        <button type="button"
          onClick={() => {
            fetchHealth();
            showToast('Health diagnostics refreshed.', '🔄');
          }}
          className="p-2 rounded bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] hover:border-[#00ff9d] flex items-center gap-1.5 font-bold"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} /> RE-DIAGNOSE
        </button>
      </div>

      {/* 2. Dead Man's Switch Alert Banner */}
      <div className={`p-4 rounded-lg border ${
        deadMansSwitch.status === 'ALERT_TRIGGERED'
          ? 'border-[#ff4757] bg-[#ff475711]'
          : 'border-[#00ff9d33] bg-[#0f1419]'
      }`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {deadMansSwitch.status === 'ALERT_TRIGGERED' ? (
              <ShieldAlert className="h-5 w-5 text-[#ff4757] animate-bounce shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-[#00ff9d] shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="font-bold text-xs uppercase text-white flex items-center gap-2">
                DEAD MAN'S SWITCH STATUS: 
                <span className={deadMansSwitch.status === 'ALERT_TRIGGERED' ? 'text-[#ff4757]' : 'text-[#00ff9d]'}>
                  {deadMansSwitch.status === 'ALERT_TRIGGERED' ? 'TRIGGERED (NO LOGS >5 MINS)' : 'ACTIVE & MONITORING'}
                </span>
              </h3>
              <p className="text-[#00ff9daa] text-[11px] mt-1">
                Monitors Suricata <code className="text-[#00ff9d]">eve.json</code> log ingestion stream. If no logs are parsed for over 300s (5 minutes), an automatic <strong className="text-[#ff4757]">CRITICAL INTERNAL_ALERT</strong> is dispatched to on-call channels.
              </p>
              <div className="mt-2 flex items-center gap-4 text-[11px] font-mono">
                <span className="text-white">
                  Last Log Ingested: <strong className="text-[#00ff9d]">{new Date(deadMansSwitch.lastLogReceivedAt).toLocaleTimeString()}</strong>
                </span>
                <span className="text-[#00ff9daa]">
                  Idle Inactivity: <strong className="text-[#ffa502]">{deadMansSwitch.secondsSinceLastLog}s</strong> / {deadMansSwitch.thresholdSeconds}s limit
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Dependencies Health Grid */}
      <div className="space-y-3">
        <h3 className="font-bold text-xs text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
          <Database className="h-4 w-4" /> CORE DEPENDENCIES STATUS
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3 rounded border border-[#00ff9d33] bg-[#0f1419] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5"><Server className="h-3.5 w-3.5 text-[#00ff9d]" /> PostgreSQL DB</span>
              <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                {dependencies.postgres.status}
              </span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">Latency: {dependencies.postgres.latencyMs}ms • Schemas Loaded</div>
          </div>

          <div className="p-3 rounded border border-[#00ff9d33] bg-[#0f1419] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-[#1e90ff]" /> InfluxDB Telemetry</span>
              <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                {dependencies.influxdb.status}
              </span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">Latency: {dependencies.influxdb.latencyMs}ms • Retention Active</div>
          </div>

          <div className="p-3 rounded border border-[#00ff9d33] bg-[#0f1419] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5"><Activity className="h-3.5 w-3.5 text-[#eccc68]" /> Redis Cache</span>
              <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                {dependencies.redis.status}
              </span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">Latency: {dependencies.redis.latencyMs}ms • Intel Cache Ready</div>
          </div>

          <div className="p-3 rounded border border-[#00ff9d33] bg-[#0f1419] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5"><Terminal className="h-3.5 w-3.5 text-[#ff4757]" /> Suricata Log Access</span>
              <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                {dependencies.suricataLogAccess.status}
              </span>
            </div>
            <div className="text-[#00ff9daa] text-[11px] truncate" title={dependencies.suricataLogAccess.path}>
              Path: {dependencies.suricataLogAccess.path}
            </div>
          </div>

          <div className="p-3 rounded border border-[#00ff9d33] bg-[#0f1419] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5"><Terminal className="h-3.5 w-3.5 text-[#70a1ff]" /> Nmap Binary</span>
              <span className="px-2 py-0.5 text-[9px] rounded font-bold bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                {dependencies.nmapAvailability.status}
              </span>
            </div>
            <div className="text-[#00ff9daa] text-[11px]">Path: {dependencies.nmapAvailability.path}</div>
          </div>
        </div>
      </div>

      {/* 4. Backend Resource Limits ("Eating its own dog food") */}
      <div className="space-y-3">
        <h3 className="font-bold text-xs text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
          <Cpu className="h-4 w-4" /> INTERNAL RESOURCE USAGE ("EATING ITS OWN DOG FOOD")
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Memory Meter */}
          <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#0f1419] space-y-2">
            <div className="flex items-center justify-between font-bold text-xs">
              <span className="text-white">BACKEND HEAP MEMORY USAGE</span>
              <span className={resources.memoryPercent > 80 ? 'text-[#ff4757]' : 'text-[#00ff9d]'}>
                {resources.memoryPercent}% ({resources.memoryUsageMb} MB / {resources.memoryLimitMb} MB)
              </span>
            </div>
            <div className="w-full bg-[#1a2332] h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  resources.memoryPercent > 80 ? 'bg-[#ff4757]' : 'bg-[#00ff9d]'
                }`}
                style={{ width: `${resources.memoryPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-[#00ff9daa]">
              {resources.memoryPercent > 80
                ? '⚠️ WARNING: Memory usage exceeds 80% limit threshold! Auto-gc triggered.'
                : 'Memory usage within normal operational limits.'}
            </p>
          </div>

          {/* Disk Meter */}
          <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#0f1419] space-y-2">
            <div className="flex items-center justify-between font-bold text-xs">
              <span className="text-white">DISK STORAGE SPACE</span>
              <span className={resources.diskPercent > 90 ? 'text-[#ff4757]' : 'text-[#00ff9d]'}>
                {resources.diskPercent}% ({resources.diskUsageGb} GB / {resources.diskTotalGb} GB)
              </span>
            </div>
            <div className="w-full bg-[#1a2332] h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  resources.diskPercent > 90 ? 'bg-[#ff4757]' : 'bg-[#00ff9d]'
                }`}
                style={{ width: `${resources.diskPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-[#00ff9daa]">
              {resources.diskPercent > 90
                ? '⚠️ WARNING: Disk usage exceeds 90% threshold!'
                : 'Sufficient storage space for logs & alerts.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
