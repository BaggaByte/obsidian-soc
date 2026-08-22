import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Search, 
  Settings, 
  Play, 
  Filter, 
  ShieldAlert, 
  Zap, 
  Layers, 
  Radio, 
  Terminal,
  Globe
} from 'lucide-react';
import { SystemSettings, ScanResult } from '../types';
import { SecurityPostureWidget } from './SecurityPostureWidget';

interface SidebarProps {
  currentView: 'command_center' | 'scan_results' | 'settings';
  setCurrentView: (view: 'command_center' | 'scan_results' | 'settings') => void;
  settings: SystemSettings;
  setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
  onLaunchScan: (targetIp: string, profile: string) => void;
  scanResults: ScanResult | null;
  onRefreshThreatFeed: () => void;
  severityFilter: string[];
  setSeverityFilter: React.Dispatch<React.SetStateAction<string[]>>;
  showToast: (msg: string, icon?: string) => void;
  connectionState?: 'LIVE' | 'RECONNECTING' | 'OFFLINE';
  activeRole?: 'admin' | 'analyst' | 'viewer';
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  currentView,
  setCurrentView,
  settings,
  setSettings,
  onLaunchScan,
  scanResults,
  onRefreshThreatFeed,
  severityFilter,
  setSeverityFilter,
  showToast,
  connectionState = 'LIVE',
  activeRole = 'analyst'
}) => {
  const [targetIp, setTargetIp] = useState('192.168.1.0/24');
  const [scanProfile, setScanProfile] = useState('Quick TCP');
  const [isScanning, setIsScanning] = useState(false);

  const availableFeeds = [
    'AlienVault OTX',
    'MISP Community',
    'Internal IOC DB',
    'VirusTotal API',
    'AbuseIPDB Feed'
  ];

  const handleToggleFeed = (feed: string) => {
    setSettings((prev) => {
      const active = prev.activeIntelFeeds.includes(feed)
        ? prev.activeIntelFeeds.filter((f) => f !== feed)
        : [...prev.activeIntelFeeds, feed];
      return { ...prev, activeIntelFeeds: active };
    });
  };

  const handleToggleSeverity = (sev: string) => {
    setSeverityFilter((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );
  };

  const handleRunScan = () => {
    setIsScanning(true);
    showToast(`Launching ${scanProfile} on ${targetIp}...`, '📡');
    setTimeout(() => {
      onLaunchScan(targetIp, scanProfile);
      setIsScanning(false);
    }, 1200);
  };

  return (
    <aside className="w-full lg:w-64 xl:w-72 border-r border-slate-800 bg-[#0f172a] p-3.5 text-xs space-y-4 shrink-0">
      {/* Primary Navigation */}
      <div className="space-y-1">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1 flex items-center gap-1.5">
          <LayoutDashboard className="h-3.5 w-3.5 text-blue-400" /> Views
        </div>
        <button
          type="button"
          onClick={() => setCurrentView('command_center')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition-colors ${
            currentView === 'command_center'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Security Operations</span>
        </button>
        <button
          type="button"
          onClick={() => setCurrentView('scan_results')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition-colors ${
            currentView === 'scan_results'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Search className="h-4 w-4 shrink-0" />
          <span>Port Reconnaissance</span>
        </button>
        <button
          type="button"
          onClick={() => setCurrentView('settings')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition-colors ${
            currentView === 'settings'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>System Settings</span>
        </button>
      </div>

      {/* Platform Security Posture Status Widget */}
      <SecurityPostureWidget connectionState={connectionState} activeRole={activeRole} />

      {/* Quick Port Reconnaissance Scan */}
      <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-3 space-y-2.5">
        <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
          <Terminal className="h-3.5 w-3.5 text-sky-400" /> Host Reconnaissance
        </div>
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase font-medium">Target IP / CIDR</label>
          <input
            type="text"
            value={targetIp}
            onChange={(e) => setTargetIp(e.target.value)}
            placeholder="192.168.1.1"
            className="w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase font-medium">Scan Profile</label>
          <select
            value={scanProfile}
            onChange={(e) => setScanProfile(e.target.value)}
            className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="Quick TCP">Quick TCP Top 100</option>
            <option value="Full SYN Scan">SYN Stealth Scan (-sS)</option>
            <option value="Version & Service Probe">Service & Version (-sV)</option>
            <option value="Vulnerability Scan">NSE Vuln Scripts (-sC)</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleRunScan}
          disabled={isScanning}
          className="w-full flex items-center justify-center gap-1.5 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium py-1.5 text-xs transition-colors"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {isScanning ? 'Probing Target...' : 'Execute Probe'}
        </button>
      </div>

      {/* Intelligence Feeds */}
      <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-3 space-y-2">
        <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
          <Globe className="h-3.5 w-3.5 text-emerald-400" /> Active Intel Feeds
        </div>
        <div className="space-y-1">
          {availableFeeds.map((feed) => {
            const isChecked = settings.activeIntelFeeds.includes(feed);
            return (
              <label
                key={feed}
                className="flex items-center justify-between p-1.5 rounded hover:bg-slate-900/60 cursor-pointer text-[11px] text-slate-300"
              >
                <span>{feed}</span>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleFeed(feed)}
                  className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-0"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Severity Filter */}
      <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-3 space-y-2">
        <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
          <Filter className="h-3.5 w-3.5 text-amber-400" /> Severity Triage
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'CRITICAL', label: 'Critical', color: 'text-rose-400 border-rose-800/60 bg-rose-950/40' },
            { id: 'HIGH', label: 'High', color: 'text-orange-400 border-orange-800/60 bg-orange-950/40' },
            { id: 'MEDIUM', label: 'Medium', color: 'text-amber-400 border-amber-800/60 bg-amber-950/40' },
            { id: 'LOW', label: 'Low', color: 'text-sky-400 border-sky-800/60 bg-sky-950/40' }
          ].map((sev) => {
            const active = severityFilter.includes(sev.id);
            return (
              <button
                type="button"
                key={sev.id}
                onClick={() => handleToggleSeverity(sev.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium border text-center transition-colors ${
                  active
                    ? sev.color
                    : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
                }`}
              >
                {sev.label}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
});
