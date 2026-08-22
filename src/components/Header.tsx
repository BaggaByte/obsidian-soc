import React, { useState, useEffect } from 'react';
import { Shield, Clock, Radio, Wifi, WifiOff, RefreshCw, LogOut } from 'lucide-react';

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

export const Header: React.FC<HeaderProps> = React.memo( ({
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
    { name: 'Sensor Grid', state: connectionState === 'LIVE' ? 'online' : 'degraded', color: connectionState === 'LIVE' ? 'bg-[#00ff9d]' : 'bg-[#ffa502]' },
    { name: 'Threat Engine', state: 'online', color: 'bg-[#00ff9d]' },
    { name: 'Data Pipeline', state: 'online', color: 'bg-[#00ff9d]' },
    { name: 'Alert System', state: 'warning', color: 'bg-[#ffa502]' }
  ];

  return (
    <header className="border-b-2 border-[#00ff9d33] bg-[#0d1117] px-4 py-3 shadow-[0_4px_20px_rgba(0,255,157,0.05)]">
      <div className="mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#00ff9d66] bg-[#1a2332] shadow-[0_0_12px_rgba(0,255,157,0.4)]">
            <Shield className="h-6 w-6 text-[#00ff9d]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-[#00ff9d] uppercase flex items-center gap-2">
              OBSIDIAN SOC <span className="text-[#00ff9d88] text-sm font-normal">// COMMAND CENTER</span>
            </h1>
            <p className="text-[10px] tracking-widest text-[#00ff9daa]">ADVANCED THREAT INTELLIGENCE & SENSOR PLATFORM v2.4.1</p>
          </div>
        </div>

        {/* Live System Status Grid */}
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#00ff9d33] bg-[#0f1419] px-4 py-2 text-xs font-mono">
          <span className="text-[#00ff9daa] uppercase text-[10px] tracking-wider font-semibold border-r border-[#00ff9d22] pr-2 flex items-center gap-1">
            <Radio className="h-3 w-3 animate-pulse text-[#00ff9d]" /> STATUS:
          </span>
          {components.map((c) => (
            <div key={c.name} className="flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-full ${c.color} status-dot-blink shadow-[0_0_8px_currentColor]`} />
              <span className="text-[#00ff9d]">{c.name}:</span>
              <span className="font-bold text-white uppercase text-[10px]">{c.state}</span>
            </div>
          ))}
        </div>

        {/* WebSocket Connection State Badge, RBAC Role Switcher & Clock */}
        <div className="flex items-center gap-2">
          {/* RBAC Role Switcher — display only; the server enforces the real role from the JWT regardless of this toggle */}
          <div className="flex items-center gap-1 rounded-md border border-[#00ff9d44] bg-[#1a2332] p-1 text-xs font-mono">
            <span className="text-[10px] text-[#00ff9daa] uppercase font-bold px-1.5">ROLE:</span>
            {(['admin', 'analyst', 'viewer'] as const).map((r) => (
              <button type="button"
                key={r}
                onClick={() => onRoleChange && onRoleChange(r)}
                className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold transition-all ${
                  activeRole === r
                    ? r === 'admin'
                      ? 'bg-[#ff4757] text-white shadow-[0_0_8px_rgba(255,71,87,0.5)]'
                      : r === 'analyst'
                      ? 'bg-[#00ff9d] text-black shadow-[0_0_8px_rgba(0,255,157,0.5)]'
                      : 'bg-[#1e90ff] text-white shadow-[0_0_8px_rgba(30,144,255,0.5)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Connection State Badge */}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-mono font-bold transition-all ${
              connectionState === 'LIVE'
                ? 'border-[#00ff9d] bg-[#00ff9d22] text-[#00ff9d] shadow-[0_0_10px_rgba(0,255,157,0.2)]'
                : connectionState === 'RECONNECTING'
                ? 'border-[#ffa502] bg-[#ffa50222] text-[#ffa502] animate-pulse'
                : 'border-[#ff4757] bg-[#ff475722] text-[#ff4757]'
            }`}
          >
            {connectionState === 'LIVE' && (
              <>
                <Wifi className="h-3.5 w-3.5 text-[#00ff9d] animate-pulse" />
                <span>LIVE</span>
                {lastPacketTimestamp && (
                  <span className="text-[10px] text-[#00ff9daa] font-normal border-l border-[#00ff9d44] pl-2">
                    Packet: {new Date(lastPacketTimestamp).toLocaleTimeString()}
                  </span>
                )}
              </>
            )}

            {connectionState === 'RECONNECTING' && (
              <>
                <RefreshCw className="h-3.5 w-3.5 text-[#ffa502] animate-spin" />
                <span>RECONNECTING #{reconnectAttempt} ({nextRetryDelaySec}s)</span>
              </>
            )}

            {connectionState === 'OFFLINE' && (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[#ff4757]" />
                <span>OFFLINE</span>
              </>
            )}
          </div>

          {/* Live UTC Clock */}
          <div className="flex items-center gap-2 rounded-md border border-[#00ff9d33] bg-[#1a2332] px-3 py-1.5 text-xs text-[#00ff9d]">
            <Clock className="h-4 w-4 text-[#00ff9d]" />
            <span className="font-mono tracking-wider font-semibold">{timeStr}</span>
          </div>

          {/* Logged-in user & Logout */}
          {username && (
            <div className="flex items-center gap-2 rounded-md border border-[#00ff9d33] bg-[#1a2332] px-3 py-1.5 text-xs">
              <span className="text-[#00ff9daa]">{username}</span>
              <button type="button"
                onClick={onLogout}
                title="Log out"
                className="flex items-center gap-1 text-[#ff4757] hover:text-white transition-colors"
               aria-label="Log Out">
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
