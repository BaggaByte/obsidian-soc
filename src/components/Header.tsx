import React, { useState, useEffect } from 'react';
import { Shield, Clock, Radio, Wifi, WifiOff, RefreshCw, LogOut, User, Activity } from 'lucide-react';

interface HeaderProps {
  connectionState?: 'LIVE' | 'RECONNECTING' | 'OFFLINE';
  lastPacketTimestamp?: string | null;
  reconnectAttempt?: number;
  nextRetryDelaySec?: number;
  activeRole?: 'admin' | 'analyst' | 'viewer';
  onRoleChange?: (role: 'admin' | 'analyst' | 'viewer') => void;
  username?: string;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = React.memo(({
  connectionState = 'LIVE',
  lastPacketTimestamp = null,
  reconnectAttempt = 0,
  nextRetryDelaySec = 1,
  activeRole = 'analyst',
  onRoleChange,
  username,
  onLogout
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const components = [
    { name: 'Sensors', state: connectionState === 'LIVE' ? 'ACTIVE' : 'DEGRADED', isLive: connectionState === 'LIVE' },
    { name: 'Detection Engine', state: 'ONLINE', isLive: true },
    { name: 'Telemetry Stream', state: 'ONLINE', isLive: true },
    { name: 'Alert Dispatch', state: 'STANDBY', isLive: true }
  ];

  return (
    <header className="border-b border-slate-800 bg-[#0f172a] px-4 py-2.5">
      <div className="mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-950/70 border border-blue-800/60 text-blue-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">OBSIDIAN</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                SOC PLATFORM
              </span>
              <span className="text-[11px] text-slate-500 font-mono">v2.4.1</span>
            </div>
            <p className="text-[11px] text-slate-400">Advanced Threat Intelligence & Incident Response</p>
          </div>
        </div>

        {/* Center: System Status Telemetry */}
        <div className="hidden xl:flex items-center gap-4 rounded-md border border-slate-800 bg-[#0b0f19] px-3.5 py-1.5 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1.5 uppercase tracking-wider border-r border-slate-800 pr-3">
            <Activity className="h-3.5 w-3.5 text-blue-400" /> Systems
          </span>
          <div className="flex items-center gap-4">
            {components.map((c) => (
              <div key={c.name} className="flex items-center gap-1.5">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    c.isLive ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className="text-slate-400 text-xs">{c.name}:</span>
                <span className="font-semibold text-slate-200 text-[11px]">{c.state}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Role context, Connection Badge, Clock & User */}
        <div className="flex items-center gap-2.5">
          {/* RBAC Role Switcher */}
          <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#0b0f19] p-1 text-xs">
            <span className="text-[10px] text-slate-400 uppercase font-semibold px-1.5">ROLE</span>
            {(['admin', 'analyst', 'viewer'] as const).map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => onRoleChange && onRoleChange(r)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  activeRole === r
                    ? r === 'admin'
                      ? 'bg-rose-950/80 text-rose-300 border border-rose-800/80'
                      : r === 'analyst'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-700 text-slate-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          {/* Connection Status Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${
              connectionState === 'LIVE'
                ? 'border-emerald-800/60 bg-emerald-950/40 text-emerald-400'
                : connectionState === 'RECONNECTING'
                ? 'border-amber-800/60 bg-amber-950/40 text-amber-400'
                : 'border-rose-800/60 bg-rose-950/40 text-rose-400'
            }`}
          >
            {connectionState === 'LIVE' && (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold">LIVE</span>
                {lastPacketTimestamp && (
                  <span className="text-[10px] text-emerald-500/80 font-mono border-l border-emerald-800/60 pl-1.5">
                    {new Date(lastPacketTimestamp).toLocaleTimeString([], { hour12: false })}
                  </span>
                )}
              </>
            )}

            {connectionState === 'RECONNECTING' && (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span className="text-[11px]">RETRY ({nextRetryDelaySec}s)</span>
              </>
            )}

            {connectionState === 'OFFLINE' && (
              <>
                <WifiOff className="h-3 w-3" />
                <span className="text-[11px]">OFFLINE</span>
              </>
            )}
          </div>

          {/* UTC Clock */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0b0f19] px-2.5 py-1 text-xs text-slate-300 font-mono">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[11px]">{timeStr}</span>
          </div>

          {/* User Info & Logout */}
          {username && (
            <div className="flex items-center gap-2 rounded-md border border-slate-800 bg-[#0b0f19] px-2.5 py-1 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300">
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium">{username}</span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                className="ml-1 text-slate-400 hover:text-rose-400 transition-colors p-0.5"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
