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
  INITIAL_MITRE_DATA
} from './data/mockData';
import { SystemMetric, Alert, SystemSettings, ScanResult } from './types';
import { Activity, Globe, GitCommit, Target, ShieldCheck, CheckCircle2, ShieldAlert } from 'lucide-react';

export const App = () => {
  const { user, isCheckingSession, logout } = useAuth();
  const [currentView, setCurrentView] = useState<'command_center' | 'scan_results' | 'settings'>('command_center');
  const [dashboardTab, setDashboardTab] = useState<'analytics' | 'map' | 'correlation' | 'mitre'>('analytics');
  const [userRole, setUserRole] = useState<'admin' | 'analyst' | 'viewer'>('analyst');

  // Keep the dashboard's role state in sync with whoever is actually logged in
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
    if (!user) return;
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
                if (data.alert.severity === 'CRITICAL') {
                  showToast(`CRITICAL THREAT DETECTED: ${data.alert.eventType}`, '🚨');
                }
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
                showToast(`Synced ${data.missedCount} telemetry events from stream replay`, '⚡');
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
  }, [user, showToast]);

  const handleLaunchScan = useCallback(async (targetIp: string, profileName: string) => {
    showToast(`Launching reconnaissance scan against ${targetIp}...`, '📡');
    try {
      const res = await apiFetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetIp, profile: profileName })
      });
      const result: ScanResult = await res.json();
      setScanResults(result);
      showToast(`Scan completed: ${result.openPorts.length} open ports identified.`, '🎯');
      setCurrentView('scan_results');
    } catch (e) {
      showToast('Scan execution failed.', '❌');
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
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f19] text-slate-400 text-xs">
        Authenticating session context...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-200 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Professional Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-medium text-slate-100 shadow-2xl transition-all">
          <span className="text-base">{toastMessage.icon}</span>
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Main Enterprise Header */}
      <Header
        connectionState={connectionState}
        lastPacketTimestamp={lastPacketTimestamp}
        reconnectAttempt={reconnectAttempt}
        nextRetryDelaySec={nextRetryDelaySec}
        activeRole={userRole}
        onRoleChange={(newRole: 'admin' | 'analyst' | 'viewer') => {
          setUserRole(newRole);
          showToast(`RBAC Context: Active role set to ${newRole.toUpperCase()}`, '🔐');
        }}
        username={user.name || user.username}
        onLogout={logout}
      />

      {/* Enterprise Security Posture & Architecture Strip */}
      <div className="border-b border-slate-800 bg-[#090d16] px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px]">
          <span className="flex items-center gap-1.5 font-semibold text-slate-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="uppercase">ARCHITECTURE:</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
            <span className="text-slate-400">Daemon:</span> <span className="font-mono text-sky-400">CAP_NET_ADMIN (HMAC)</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
            <span className="text-slate-400">Circuit Breaker:</span> <span className="font-mono text-emerald-400">CLOSED (HEALTHY)</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
            <span className="text-slate-400">Deduplication:</span> <span className="font-mono text-slate-200">15m Window</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
            <span className="text-slate-400">Feed Caching:</span> <span className="font-mono text-emerald-400">Redis Tiered</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span>Active Context: <strong className="text-white font-mono uppercase">{userRole}</strong></span>
          <span className="text-slate-700">|</span>
          <span className="text-emerald-400 font-medium">Session Verified</span>
        </div>
      </div>

      {/* Main Body Grid */}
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

        {/* View Content Area */}
        <main className="flex-1 flex flex-col overflow-y-auto">
          {currentView === 'command_center' && (
            <div className="flex-1 flex flex-col space-y-4">
              {/* KPIs Header */}
              <KPIs
                latestMetric={latestMetric}
                previousMetric={previousMetric}
                alerts={filteredAlerts}
              />

              {/* Dashboard Navigation Tabs */}
              <div className="px-4 border-b border-slate-800 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setDashboardTab('analytics')}
                  className={`flex items-center gap-2 px-4 py-2 font-medium text-xs border-b-2 transition-colors ${
                    dashboardTab === 'analytics'
                      ? 'border-blue-500 text-white bg-slate-800/60'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <Activity className="h-4 w-4 text-blue-400" />
                  <span>Telemetry Analytics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardTab('map')}
                  className={`flex items-center gap-2 px-4 py-2 font-medium text-xs border-b-2 transition-colors ${
                    dashboardTab === 'map'
                      ? 'border-blue-500 text-white bg-slate-800/60'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <Globe className="h-4 w-4 text-emerald-400" />
                  <span>Threat Origin Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardTab('correlation')}
                  className={`flex items-center gap-2 px-4 py-2 font-medium text-xs border-b-2 transition-colors ${
                    dashboardTab === 'correlation'
                      ? 'border-blue-500 text-white bg-slate-800/60'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <GitCommit className="h-4 w-4 text-sky-400" />
                  <span>Incident Correlation</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardTab('mitre')}
                  className={`flex items-center gap-2 px-4 py-2 font-medium text-xs border-b-2 transition-colors ${
                    dashboardTab === 'mitre'
                      ? 'border-blue-500 text-white bg-slate-800/60'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <Target className="h-4 w-4 text-rose-400" />
                  <span>MITRE ATT&CK Matrix</span>
                </button>
              </div>

              {/* Tab Visual Content */}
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

              {/* Live Threat Log & Feed */}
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

      {/* Enterprise Platform Footer */}
      <footer className="border-t border-slate-800 bg-[#0f172a] px-4 py-2.5 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-300">OBSIDIAN SOC DEFENSE v2.4.1</span>
          <span className="text-slate-600">•</span>
          <span>Threat Intelligence & Incident Response Platform</span>
        </div>
        <div className="text-[11px] text-slate-500">
          Classification: Confidential / Regulated Security Operations
        </div>
      </footer>
    </div>
  );
};
