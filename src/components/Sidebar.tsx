import React, { useState } from 'react';
import { 
  SlidersHorizontal, 
  Globe2, 
  Globe,
  Target, 
  ShieldAlert, 
  Zap, 
  Play, 
  FileSpreadsheet, 
  FileText,
  BellRing, 
  Bell,
  RefreshCw, 
  Settings, 
  LayoutDashboard, 
  Search, 
  FileSearch,
  CheckCircle2,
  Sliders,
  Filter,
  AlertTriangle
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

export const Sidebar: React.FC<SidebarProps> = React.memo( ({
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
    'Custom Feeds'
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
    showToast(`Executing ${scanProfile} on ${targetIp}...`);
    setTimeout(() => {
      onLaunchScan(targetIp, scanProfile);
      setIsScanning(false);
    }, 1200);
  };

  return (
    <aside className="w-full lg:w-72 border-r border-[#00ff9d33] bg-[#0d1117] p-4 text-xs font-mono space-y-5">
      {/* Navigation Shortcuts - Glow reserved strictly for active navigation tab */}
      <div className="space-y-1.5">
        <div className="text-[10px] tracking-widest text-[#00ff9daa] uppercase font-bold border-b border-[#00ff9d22] pb-1 flex items-center gap-1">
          <LayoutDashboard className="h-3 w-3 text-[#00ff9d]" /> NAVIGATION
        </div>
        <button type="button"
          onClick={() => setCurrentView('command_center')}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded transition-all border text-xs font-bold ${
            currentView === 'command_center'
              ? 'bg-[#1a2332] border-[#00ff9d] text-[#00ff9d] shadow-[0_0_12px_rgba(0,255,157,0.4)]'
              : 'border-[#00ff9d22] text-[#00ff9daa] hover:text-[#00ff9d] hover:border-[#00ff9d66]'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>COMMAND CENTER</span>
        </button>
        <button type="button"
          onClick={() => setCurrentView('scan_results')}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded transition-all border text-xs font-bold ${
            currentView === 'scan_results'
              ? 'bg-[#1a2332] border-[#00ff9d] text-[#00ff9d] shadow-[0_0_12px_rgba(0,255,157,0.4)]'
              : 'border-[#00ff9d22] text-[#00ff9daa] hover:text-[#00ff9d] hover:border-[#00ff9d66]'
          }`}
        >
          <Search className="h-4 w-4" />
          <span>SCAN ANALYSIS</span>
        </button>
        <button type="button"
          onClick={() => setCurrentView('settings')}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded transition-all border text-xs font-bold ${
            currentView === 'settings'
              ? 'bg-[#1a2332] border-[#00ff9d] text-[#00ff9d] shadow-[0_0_12px_rgba(0,255,157,0.4)]'
              : 'border-[#00ff9d22] text-[#00ff9daa] hover:text-[#00ff9d] hover:border-[#00ff9d66]'
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>SYSTEM SETTINGS</span>
        </button>
      </div>

      {/* Platform Security Posture Self-Status Widget */}
      <SecurityPostureWidget connectionState={connectionState} activeRole={activeRole} />

      {/* Section Header */}
      <div className="text-[#00ff9d] font-bold text-xs tracking-wider border-b border-[#00ff9d33] pb-1.5 uppercase flex items-center gap-1.5">
        <SlidersHorizontal className="h-4 w-4 text-[#00ff9d]" /> OPERATIONS CONTROL
      </div>

      {/* Telemetry & Analysis Config */}
      <div className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 p-3 space-y-3">
        <div className="text-[#00ff9d] font-semibold flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5" /> Telemetry Polling
        </div>
        <div>
          <div className="flex justify-between text-[#00ff9daa] text-[11px] mb-1">
            <span>Interval (sec)</span>
            <span className="text-[#00ff9d] font-bold">{settings.pollingInterval}s</span>
          </div>
          <input
            type="range"
            min="1"
            max="30"
            value={settings.pollingInterval}
            onChange={(e) => setSettings({ ...settings, pollingInterval: Number(e.target.value) })}
            className="w-full accent-[#00ff9d] bg-[#0a0e17] cursor-pointer"
          />
        </div>
        <div>
          <label htmlFor="sidebar-input-1" className="text-[#00ff9daa] text-[11px] block mb-1">Analysis Window</label>
          <select id="sidebar-input-1" className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 focus:outline-none focus:border-[#00ff9d]">
            <option>Last Hour</option>
            <option>Last 6 Hours</option>
            <option>Last 24 Hours</option>
            <option>Custom</option>
          </select>
        </div>
      </div>

      {/* Threat Intel Feeds */}
      <div className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 p-3 space-y-3">
        <div className="text-[#00ff9d] font-semibold flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" /> Threat Intel Feeds
        </div>
        <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
          {availableFeeds.map((feed) => {
            const active = settings.activeIntelFeeds.includes(feed);
            return (
              <label
                key={feed}
                onClick={() => handleToggleFeed(feed)}
                className="flex items-center gap-2 cursor-pointer text-[#00ff9daa] hover:text-[#00ff9d] text-[11px]"
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => {}}
                  className="accent-[#00ff9d]"
                />
                <span>{feed}</span>
              </label>
            );
          })}
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-[#00ff9d22]">
          <span className="text-[#00ff9daa] text-[11px]">Auto-correlate IOCs</span>
          <button type="button"
            onClick={() => setSettings({ ...settings, autoCorrelateIocs: !settings.autoCorrelateIocs })}
            className={`w-9 h-5 rounded-full transition-colors relative ${
              settings.autoCorrelateIocs ? 'bg-[#00ff9d]' : 'bg-[#1a2332] border border-[#00ff9d33]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#0a0e17] transition-transform ${
                settings.autoCorrelateIocs ? 'transform translate-x-4' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Active Reconnaissance Scanner */}
      <div className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 p-3 space-y-3">
        <div className="text-[#00ff9d] font-semibold flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5" /> Active Reconnaissance
        </div>
        <div>
          <label className="text-[#00ff9daa] text-[11px] block mb-1">Target IP / CIDR</label>
          <input
            type="text"
            value={targetIp}
            onChange={(e) => setTargetIp(e.target.value)}
            className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 text-xs focus:outline-none focus:border-[#00ff9d]"
          />
        </div>
        <div>
          <label htmlFor="sidebar-input-2" className="text-[#00ff9daa] text-[11px] block mb-1">Scan Profile</label>
          <select id="sidebar-input-2"
            value={scanProfile}
            onChange={(e) => setScanProfile(e.target.value)}
            className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 text-xs focus:outline-none focus:border-[#00ff9d]"
          >
            <option>Quick TCP</option>
            <option>Full SYN</option>
            <option>Service Detection</option>
            <option>Vulnerability Scan</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button"
            onClick={handleRunScan}
            disabled={isScanning}
            className="flex items-center justify-center gap-1 bg-[#1a2332] border border-[#00ff9d66] hover:border-[#00ff9d] hover:shadow-[0_0_12px_rgba(0,255,157,0.4)] text-[#00ff9d] py-1.5 rounded transition-all font-bold text-[11px]"
          >
            <Play className={`h-3 w-3 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'SCANNING...' : 'LAUNCH'}</span>
          </button>
          <button type="button"
            onClick={() => setCurrentView('scan_results')}
            disabled={!scanResults}
            className={`flex items-center justify-center gap-1 border py-1.5 rounded transition-all font-bold text-[11px] ${
              scanResults
                ? 'bg-[#1a2332] border-[#00ff9d66] text-[#00ff9d] hover:border-[#00ff9d]'
                : 'border-gray-800 text-gray-600 cursor-not-allowed'
            }`}
          >
            <FileText className="h-3 w-3" />
            <span>RESULTS</span>
          </button>
        </div>
      </div>

      {/* Alert Operations */}
      <div className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 p-3 space-y-3">
        <div className="text-[#00ff9d] font-semibold flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5" /> Alert Operations
        </div>
        <div>
          <span className="text-[#00ff9daa] text-[11px] block mb-1">Filter by Severity</span>
          <div className="flex flex-wrap gap-1">
            {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => {
              const active = severityFilter.includes(s);
              return (
                <button type="button"
                  key={s}
                  onClick={() => handleToggleSeverity(s)}
                  className={`px-2 py-0.5 text-[10px] rounded border transition-all ${
                    active
                      ? 'bg-[#00ff9d22] border-[#00ff9d] text-[#00ff9d]'
                      : 'border-[#00ff9d22] text-[#00ff9daa] hover:text-[#00ff9d]'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <button type="button"
          onClick={() => {
            onRefreshThreatFeed();
            showToast('Threat feed cache refreshed.', '🔄');
          }}
          className="w-full flex items-center justify-center gap-1.5 bg-[#0a0e17] border border-[#00ff9d33] hover:border-[#00ff9d] text-[#00ff9d] py-1.5 rounded transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Threat Feed</span>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="space-y-2">
        <div className="text-[#00ff9d] font-semibold flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5" /> Quick Actions
        </div>
        <button type="button"
          onClick={() => {
            const fileName = `SOC_Report_${new Date().toISOString().replace(/[-:T.]/g, '').substring(0, 12)}.pdf`;
            showToast(`Report generated: ${fileName}`, '📤');
          }}
          className="w-full text-left bg-[#1a2332] border border-[#00ff9d33] hover:border-[#00ff9d] hover:shadow-[0_0_10px_rgba(0,255,157,0.2)] text-[#00ff9d] px-3 py-1.5 rounded transition-all flex items-center gap-2"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Export Incident Report</span>
        </button>
        <button type="button"
          onClick={() => showToast('Test alert dispatched to on-call team!', '🔔')}
          className="w-full text-left bg-[#1a2332] border border-[#00ff9d33] hover:border-[#00ff9d] hover:shadow-[0_0_10px_rgba(0,255,157,0.2)] text-[#00ff9d] px-3 py-1.5 rounded transition-all flex items-center gap-2"
        >
          <Bell className="h-3.5 w-3.5" />
          <span>Test Alert System</span>
        </button>
      </div>
    </aside>
  );
});
