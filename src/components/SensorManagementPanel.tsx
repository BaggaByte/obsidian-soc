import React, { useState, useEffect } from 'react';
import { SensorNode } from '../types';
import { ShieldCheck, Server, Plus, Download, RefreshCw, Send, CheckCircle2, Lock, Cpu, HardDrive, Globe } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

interface SensorManagementPanelProps {
  showToast: (msg: string, icon?: string) => void;
}

export const SensorManagementPanel: React.FC<SensorManagementPanelProps> = ({ showToast }) => {
  const [sensors, setSensors] = useState<SensorNode[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Register Form State
  const [sensorName, setSensorName] = useState('');
  const [sensorLocation, setSensorLocation] = useState('');
  const [sensorIp, setSensorIp] = useState('');
  const [newCert, setNewCert] = useState<string | null>(null);

  const fetchSensors = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch('/api/sensors');
      if (res.ok) setSensors(await res.json());
    } catch (e) {
      console.error('Failed to fetch sensors:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSensors();
  }, []);

  const handleRegisterSensor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sensorName || !sensorIp) {
      showToast('Sensor Name and IP address required', '⚠️');
      return;
    }

    try {
      const res = await apiFetch('/api/sensors/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: sensorName, location: sensorLocation, ip: sensorIp })
      });

      if (res.ok) {
        const data = await res.json();
        showToast(`Registered sensor node ${sensorName} with mTLS 1.3 cert!`, '🔒');
        setNewCert(data.mtlsCert);
        setSensorName('');
        setSensorLocation('');
        setSensorIp('');
        fetchSensors();
      }
    } catch (e) {
      showToast('Error registering sensor node', '❌');
    }
  };

  const handlePushConfig = async (id: string, name: string) => {
    try {
      const res = await apiFetch(`/api/sensors/${id}/push-config`, { method: 'POST' });
      if (res.ok) {
        showToast(`Pushed Sigma rules & config to sensor ${name}`, '⚡');
        fetchSensors();
      }
    } catch (e) {
      showToast('Failed to push config update', '❌');
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* 1. Sensor Architecture Header */}
      <div className="p-4 rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
        <div>
          <h2 className="text-sm font-bold text-[#00ff9d] uppercase tracking-wider flex items-center gap-2">
            <Server className="h-4 w-4 text-[#00ff9d]" /> LIGHTWEIGHT DISTRIBUTED SENSOR ARCHITECTURE
          </h2>
          <p className="text-[11px] text-[#00ff9daa] mt-0.5">
            Remote sensor nodes stream Suricata logs & netflow telemetry over <strong className="text-[#00ff9d]">TLS 1.3 with mTLS mutual authentication</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/sensors/download-agent"
            download="obsidian_sensor_agent.py"
            className="flex items-center gap-1.5 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-3 py-1.5 rounded font-bold transition-all text-xs"
          >
            <Download className="h-3.5 w-3.5" /> DOWNLOAD SENSOR AGENT (.PY)
          </a>
          <button type="button"
            onClick={() => {
              fetchSensors();
              showToast('Refreshed sensor node list.', '🔄');
            }}
            className="p-1.5 rounded bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] hover:border-[#00ff9d]"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Registered Sensors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sensors.map((s) => (
          <div key={s.id} className="p-4 rounded-lg border border-[#00ff9d33] bg-[#0f1419] space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2">
              <span className="font-bold text-white text-xs flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#00ff9d]" /> {s.name}
              </span>
              <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-[#00ff9d22] text-[#00ff9d] border border-[#00ff9d44]">
                ● {s.status}
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">Location:</span>
                <span className="text-white font-bold">{s.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">IP Address:</span>
                <span className="text-[#00ff9d] font-mono">{s.ip}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">Transport Security:</span>
                <span className="text-[#00ff9d] font-bold flex items-center gap-1 text-[10px]">
                  <Lock className="h-3 w-3" /> TLS 1.3 mTLS
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">CPU / RAM Load:</span>
                <span className="text-white">{s.cpuLoad}% CPU • {s.ramUsage}% RAM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">Active Config:</span>
                <span className="text-[#eccc68] font-mono">{s.configVersion} ({s.activeRulesCount} rules)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#00ff9daa]">24h Logs Streamed:</span>
                <span className="text-white font-bold">{s.logsIngested24h.toLocaleString()}</span>
              </div>
            </div>

            <button type="button"
              onClick={() => handlePushConfig(s.id, s.name)}
              className="w-full py-1.5 rounded bg-[#1a2332] border border-[#00ff9d44] text-[#00ff9d] hover:bg-[#00ff9d] hover:text-[#0a0e17] transition-all font-bold flex items-center justify-center gap-1.5 text-[11px]"
            >
              <Send className="h-3 w-3" /> PUSH LATEST SIGMA RULES CONFIG
            </button>
          </div>
        ))}
      </div>

      {/* 3. Register New Sensor Form */}
      <form onSubmit={handleRegisterSensor} className="rounded-lg border border-[#00ff9d33] bg-[#1a2332]/80 p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#00ff9d]" /> REGISTER NEW SENSOR NODE & GENERATE mTLS CERTIFICATE
        </h3>
        <p className="text-[#00ff9daa] text-[11px]">
          Provision a new remote sensor agent. Generates mTLS TLS 1.3 client credentials for secure WebSocket streaming.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-[#00ff9daa] mb-1">Sensor Node Name</label>
            <input
              type="text"
              placeholder="e.g. AWS-West-DMZ-Sensor"
              value={sensorName}
              onChange={(e) => setSensorName(e.target.value)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
          <div>
            <label className="block text-[#00ff9daa] mb-1">Geographic / Cloud Location</label>
            <input
              type="text"
              placeholder="e.g. us-west-2 (Oregon)"
              value={sensorLocation}
              onChange={(e) => setSensorLocation(e.target.value)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
          <div>
            <label className="block text-[#00ff9daa] mb-1">Sensor Remote IP Address</label>
            <input
              type="text"
              placeholder="e.g. 54.212.90.11"
              value={sensorIp}
              onChange={(e) => setSensorIp(e.target.value)}
              className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-3 py-1.5 focus:outline-none focus:border-[#00ff9d]"
            />
          </div>
        </div>

        <button
          type="submit"
          className="flex items-center gap-2 bg-[#00ff9d] text-[#0a0e17] hover:bg-[#00ff9d]/80 px-4 py-2 rounded font-bold transition-all text-xs"
        >
          <Lock className="h-4 w-4" /> REGISTER & GENERATE SENSOR mTLS CERT
        </button>
      </form>

      {/* Generated Certificate Display */}
      {newCert && (
        <div className="p-4 rounded-lg border border-[#00ff9d] bg-[#0a0e17] space-y-2">
          <div className="flex items-center justify-between font-bold text-[#00ff9d]">
            <span>mTLS CLIENT CERTIFICATE CREATED FOR SENSOR AGENT</span>
            <button type="button"
              onClick={() => setNewCert(null)}
              className="text-[#00ff9daa] hover:text-white text-[11px]"
            >
              [Dismiss]
            </button>
          </div>
          <pre className="p-3 bg-[#0f1419] rounded border border-[#00ff9d33] text-[10px] text-[#00ff9daa] overflow-x-auto font-mono">
            {newCert}
          </pre>
        </div>
      )}
    </div>
  );
};
