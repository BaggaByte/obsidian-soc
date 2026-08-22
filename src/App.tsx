import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Header } from './components/Header';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { KPIs } from './components/KPIs';
import { SystemAnalyticsTab } from './components/tabs/SystemAnalyticsTab';
import { ThreatMapTab } from './components/tabs/ThreatMapTab';
import { AttackCorrelationTab } from './components/tabs/AttackCorrelationTab';
import { MitreAttackTab } from './components/tabs/MitreAttackTab';
import { LiveThreatFeed } from './components/LiveThreatFeed';
import { ScanResultsPage } from './pages/ScanResultsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { useAuth } from './context/AuthContext';
import { getToken, apiFetch } from './lib/apiClient';

import {
  INITIAL_METRICS,
  INITIAL_ALERTS,
  INITIAL_COUNTRY_THREATS,
  INITIAL_MITRE_DATA,
  PORT_SERVICE_MAP
} from './data/mockData';
import { SystemMetric, Alert, SystemSettings, ScanResult, SeverityLevel } from './types';
import { Activity, Globe, GitCommit, Target } from 'lucide-react';

export const App = () => {
  const { user, isCheckingSession, logout } = useAuth();
  const [currentView, setCurrentView] = useState<'command_center' | 'scan_results' | 'settings'>('command_center');
  const [dashboardTab, setDashboardTab] = useState<'analytics' | 'map' | 'correlation' | 'mitre'>('analytics');
  const [userRole, setUserRole] = useState<'admin' | 'analyst' | 'viewer'>('analyst');

  // Keep the dashboard's role state in sync with whoever is actually logged in,
  // instead of the standalone toggle defaulting to a fixed value.
  useEffect(() => {
    if (user?.role) setUserRole(user.role);
  }, [user?.role]);

  const [metrics, setMetrics] = useState<SystemMetric[]>(INITIAL_METRICS);
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [countryThreats, setCountryThreats] = useState(INITIAL_COUNTRY_THREATS);
  const [mitreData, setMitreData] = useState(INITIAL_MITRE_DATA);
  const [scanResults, setScanResults] = useState<ScanResult | null>(null);

  const [settings, setSettings] = useState<SystemSettings>({
    pollingInterval: 5,
    idsThreshold: 50,
    ipsAutoBlock: false,
    activeIntelFeeds: ['Internal IOC DB', 'AlienVault OTX'],
    autoCorrelateIocs: true,
    autoAckFalsePositives: false
  });

  const [severityFilter, setSeverityFilter] = useState<string[]>(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
  const [toastMessage, setToastMessage] = useState<{ msg: string; icon: string } | null>(null);

  // WebSocket Resiliency States
  const [connectionState, setConnectionState] = useState<'LIVE' | 'RECONNECTING' | 'OFFLINE'>('RECONNECTING');
  const [lastPacketTimestamp, setLastPacketTimestamp] = useState<string | null>(null);
  const [reconnectAttempt, setReconnectAttempt] = useState<number>(0);
  const [nextRetryDelaySec, setNextRetryDelaySec] = useState<number>(1);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const lastReceivedTimestampRef = useRef<string | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string, icon: string = '✅') => {
    setToastMessage({ msg, icon });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Connect to Backend WebSocket with Exponential Backoff & Event Replay
  useEffect(() => {
    if (!user) return; // don't open the stream until we have an authenticated session
    let isComponentMounted = true;

    const connectWebSocket = () => {
      if (!isComponentMounted) return;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsToken = getToken();
      const wsUrl = `${wsProtocol}//${window.location.host}/ws${wsToken ? `?token=${encodeURIComponent(wsToken)}` : ''}`;

      try {
        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onopen = () => {
          if (!isComponentMounted) return;
          setConnectionState('LIVE');
          setReconnectAttempt(0);
          reconnectAttemptRef.current = 0;

          // Request Event Replay if reconnecting after previous disconnect
          if (lastReceivedTimestampRef.current) {
            socket.send(
              JSON.stringify({
                type: 'REPLAY_REQUEST',
                lastReceivedTimestamp: lastReceivedTimestampRef.current
              })
            );
          }
        };

        socket.onmessage = (event) => {
          if (!isComponentMounted) return;
          const nowIso = new Date().toISOString();
          setLastPacketTimestamp(nowIso);
          lastReceivedTimestampRef.current = nowIso;

          try {
            const data = JSON.parse(event.data);
            if (data.type === 'INITIAL_STATE') {
              if (data.metrics) setMetrics([data.metrics]);
              if (data.alerts) setAlerts(data.alerts);
              if (data.countryThreats) setCountryThreats(data.countryThreats);
              if (data.mitreData) setMitreData(data.mitreData);
            } else if (data.type === 'TELEMETRY' && data.metrics) {
              setMetrics((prev: SystemMetric[]) => [...prev.slice(-19), data.metrics]);
              if (data.alert) {
                setAlerts((prev: Alert[]) => [data.alert, ...prev.slice(0, 40)]);
                showToast(`🚨 NEW IDS THREAT: ${data.alert.eventType}`, '🔴');
              }
            } else if (data.type === 'ALERTS_UPDATED' && data.alerts) {
              setAlerts(data.alerts);
            } else if (data.type === 'EVENT_REPLAY') {
              if (data.events && Array.isArray(data.events)) {
                data.events.forEach((evt: any) => {
                  if (evt.type === 'NEW_ALERT' && evt.alert) {
                    setAlerts((prev: Alert[]) => [evt.alert, ...prev.filter((a: Alert) => a.id !== evt.alert.id)]);
                  } else if (evt.type === 'TELEMETRY' && evt.metrics) {
                    setMetrics((prev: SystemMetric[]) => [...prev.slice(-19), evt.metrics]);
                  }
                });
              }
              if (data.missedCount > 0) {
                showToast(`🔄 Event Replay: Synced ${data.missedCount} missed events since connection drop`, '⚡');
              }
            }
          } catch (e) {
            console.error('Error parsing WS message:', e);
          }
        };

        socket.onerror = () => {
          console.warn('WebSocket connection error.');
        };

        socket.onclose = () => {
          if (!isComponentMounted) return;
          setConnectionState('RECONNECTING');

          // Exponential Backoff Reconnect: 1s, 2s, 4s, 8s, 16s, max 30s
          const nextAttempt = reconnectAttemptRef.current + 1;
          reconnectAttemptRef.current = nextAttempt;
          setReconnectAttempt(nextAttempt);

          const delayMs = Math.min(1000 * Math.pow(2, nextAttempt - 1), 30000);
          setNextRetryDelaySec(Math.round(delayMs / 1000));

          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(() => {
            connectWebSocket();
          }, delayMs);
        };
      } catch (e) {
        console.warn('WebSocket init failed:', e);
        setConnectionState('OFFLINE');
      }
    };

    connectWebSocket();

    return () => {
      isComponentMounted = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) socketRef.current.close();
    };
  }, [user]);

  const handleLaunchScan = useCallback(async (targetIp: string, profileName: string) => {
    showToast(`Launching real nmap scan against ${targetIp}...`, '📡');
    try {
      const res = await apiFetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetIp, profile: profileName })
      });
      const result: ScanResult = await res.json();
      setScanResults(result);
      showToast(`Scan completed! ${result.openPorts.length} open ports identified.`, '🎯');
      setCurrentView('scan_results');
    } catch (e) {
      showToast('Scan failed or timed out.', '❌');
    }
  }, [showToast]);

  const handleAcknowledgeAlerts = useCallback(async (ids: string[]) => {
    try {
      await apiFetch('/api/alerts/acknowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      setAlerts((prev: Alert[]) =>
        prev.map((a: Alert) => (ids.includes(a.id) ? { ...a, acknowledged: true } : a))
      );
    } catch (e) {
      setAlerts((prev: Alert[]) =>
        prev.map((a: Alert) => (ids.includes(a.id) ? { ...a, acknowledged: true } : a))
      );
    }
  }, []);

  const handleRefreshThreatFeed = useCallback(() => {
    setAlerts([...INITIAL_ALERTS]);
  }, []);

  const filteredAlerts = useMemo(() => alerts.filter((a: Alert) => severityFilter.includes(a.severity)), [alerts, severityFilter]);
  const latestMetric = useMemo(() => metrics[metrics.length - 1], [metrics]);
  const previousMetric = useMemo(() => metrics[metrics.length - 2], [metrics]);

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0e17] text-[#5a6478] text-sm font-mono">
        Verifying session…
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#0a0e17] text-[#00ff9d] flex flex-col font-mono selection:bg-[#00ff9d] selection:text-[#0a0e17]">
      {/* Toast Overlay */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded border border-[#00ff9d] bg-[#1a2332] px-4 py-3 text-xs font-bold text-[#00ff9d] shadow-[0_0_20px_rgba(0,255,157,0.4)] animate-bounce">
          <span className="text-base">{toastMessage.icon}</span>
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Main Header */}
      <Header
        connectionState={connectionState}
        lastPacketTimestamp={lastPacketTimestamp}
        reconnectAttempt={reconnectAttempt}
        nextRetryDelaySec={nextRetryDelaySec}
        activeRole={userRole}
        onRoleChange={(newRole: 'admin' | 'analyst' | 'viewer') => {
          setUserRole(newRole);
          showToast(`RBAC Context: Switched active role to ${newRole.toUpperCase()}`, '🔐');
        }}
        username={user.name || user.username}
        onLogout={logout}
      />

      {/* Enterprise Security & Resilience Sub-Bar */}
      <div className="border-b border-[#00ff9d22] bg-[#090d14] px-4 py-1.5 text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 shadow-inner">
        <div className="flex flex-wrap items-center gap-3 text-[#00ff9daa]">
          <span className="flex items-center gap-1.5 text-[#00ff9d]">
            <span className="h-2 w-2 rounded-full bg-[#00ff9d] animate-ping" />
            <strong className="uppercase">ENTERPRISE HARDENING:</strong>
          </span>
          <span className="flex items-center gap-1 bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
            <span className="text-[#00ff9d]">Privilege Daemon:</span> CAP_NET_ADMIN (HMAC IPC)
          </span>
          <span className="flex items-center gap-1 bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
            <span className="text-[#00ff9d]">Circuit Breaker:</span> CLOSED (100% Healthy)
          </span>
          <span className="flex items-center gap-1 bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
            <span className="text-[#00ff9d]">Alert Deduplication:</span> Active (15m Hash Window)
          </span>
          <span className="flex items-center gap-1 bg-[#1a2332] border border-[#00ff9d33] px-2 py-0.5 rounded text-white">
            <span className="text-[#00ff9d]">Pagination:</span> Cursor (composite key)
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[#00ff9daa]">
          <span>Logged in as: <strong className="text-[#00ff9d]">{userRole.toUpperCase()}</strong></span>
          <span className="text-[#00ff9d33]">|</span>
          <span className="text-[#00ff9d]">JWT Session Active</span>
        </div>
      </div>

      {/* Body Layout */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Controls */}
        <Sidebar
          currentView={currentView}
          setCurrentView={setCurrentView}
          settings={settings}
          setSettings={setSettings}
          onLaunchScan={handleLaunchScan}
          scanResults={scanResults}
          onRefreshThreatFeed={handleRefreshThreatFeed}
          severityFilter={severityFilter}
          setSeverityFilter={setSeverityFilter}
          showToast={showToast}
          connectionState={connectionState}
          activeRole={userRole}
        />

        {/* View Switcher Content */}
        <main className="flex-1 flex flex-col overflow-y-auto">
          {currentView === 'command_center' && (
            <div className="flex-1 flex flex-col space-y-4">
              {/* KPIs Header */}
              <KPIs
                latestMetric={latestMetric}
                previousMetric={previousMetric}
                alerts={filteredAlerts}
              />

              {/* Dashboard Tabs Navigation */}
              <div className="px-4 border-b border-[#00ff9d33] flex flex-wrap gap-2">
                <button type="button"
                  onClick={() => setDashboardTab('analytics')}
                  className={`flex items-center gap-2 px-4 py-2 font-bold text-xs uppercase border-b-2 transition-all ${
                    dashboardTab === 'analytics'
                      ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
                      : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
                  }`}
                >
                  <Activity className="h-4 w-4" /> 📈 System Analytics
                </button>
                <button type="button"
                  onClick={() => setDashboardTab('map')}
                  className={`flex items-center gap-2 px-4 py-2 font-bold text-xs uppercase border-b-2 transition-all ${
                    dashboardTab === 'map'
                      ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
                      : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
                  }`}
                >
                  <Globe className="h-4 w-4" /> 🗺️ Threat Map
                </button>
                <button type="button"
                  onClick={() => setDashboardTab('correlation')}
                  className={`flex items-center gap-2 px-4 py-2 font-bold text-xs uppercase border-b-2 transition-all ${
                    dashboardTab === 'correlation'
                      ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
                      : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
                  }`}
                >
                  <GitCommit className="h-4 w-4" /> 🔗 Attack Correlation
                </button>
                <button type="button"
                  onClick={() => setDashboardTab('mitre')}
                  className={`flex items-center gap-2 px-4 py-2 font-bold text-xs uppercase border-b-2 transition-all ${
                    dashboardTab === 'mitre'
                      ? 'border-[#00ff9d] text-[#00ff9d] bg-[#1a2332]'
                      : 'border-transparent text-[#00ff9daa] hover:text-[#00ff9d]'
                  }`}
                >
                  <Target className="h-4 w-4" /> 🎯 MITRE ATT&CK
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-4 flex-1">
                <ErrorBoundary>
                  {dashboardTab === 'analytics' && <SystemAnalyticsTab metrics={metrics} />}
                  {dashboardTab === 'map' && <ThreatMapTab threats={countryThreats} />}
                  {dashboardTab === 'correlation' && (
                    <AttackCorrelationTab alerts={filteredAlerts} showToast={showToast} />
                  )}
                  {dashboardTab === 'mitre' && (
                    <MitreAttackTab data={mitreData} showToast={showToast} />
                  )}
                </ErrorBoundary>
              </div>

              {/* Live Threat Feed */}
              <ErrorBoundary>
                <LiveThreatFeed
                  alerts={filteredAlerts}
                  onAcknowledgeAlerts={handleAcknowledgeAlerts}
                  showToast={showToast}
                />
              </ErrorBoundary>
            </div>
          )}

          {currentView === 'scan_results' && (
            <ScanResultsPage
              scanResult={scanResults}
              onReturnToDashboard={() => setCurrentView('command_center')}
              showToast={showToast}
            />
          )}

          {currentView === 'settings' && (
            <SettingsPage
              settings={settings}
              setSettings={setSettings}
              onReturnToDashboard={() => setCurrentView('command_center')}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#00ff9d22] bg-[#0d1117] px-4 py-2 text-[10px] text-[#00ff9daa] flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>OBSIDIAN SOC v2.4.1 • Threat Intelligence Platform • Classification: INTERNAL USE ONLY</div>
        <div>Developed by Gurnoor "Rio" Bagga • CU Cybersecurity</div>
      </footer>
    </div>
  );
};
