import React, { useState, useEffect } from 'react';
import { SensorNode } from '../types';
import { ShieldCheck, Server, Plus, Download, RefreshCw, Send, CheckCircle2, Lock, Globe } from 'lucide-react';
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

  return (
    <div className="space-y-4 text-xs">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-200">Distributed Sensor Grid (mTLS 1.3 Mesh)</h2>
        <p className="text-slate-400 text-xs">Register and monitor remote network sensors with mutual TLS certificate authentication</p>
      </div>

      {/* Registration Form */}
      <form onSubmit={handleRegisterSensor} className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
        <div className="text-xs font-semibold text-slate-300">Enroll New Sensor Node</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Sensor Identifier</label>
            <input
              type="text"
              placeholder="e.g. edge-fw-eu-west-1"
              value={sensorName}
              onChange={(e) => setSensorName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Physical / Cloud Location</label>
            <input
              type="text"
              placeholder="e.g. Frankfurt DC / AWS eu-central-1"
              value={sensorLocation}
              onChange={(e) => setSensorLocation(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[11px] mb-1">Internal IP Address</label>
            <input
              type="text"
              placeholder="e.g. 10.100.4.15"
              value={sensorIp}
              onChange={(e) => setSensorIp(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Issue Certificate & Enroll Node
          </button>
        </div>
      </form>

      {/* mTLS Cert Display if newly generated */}
      {newCert && (
        <div className="p-3 bg-slate-950 border border-emerald-800/80 rounded-lg space-y-2">
          <div className="flex items-center justify-between text-emerald-400 font-medium">
            <span className="flex items-center gap-1.5"><Lock className="h-4 w-4" /> Generated Sensor Client Certificate (mTLS 1.3)</span>
            <button
              type="button"
              onClick={() => setNewCert(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
          <pre className="p-2.5 bg-[#0b0f19] rounded border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto">
            {newCert}
          </pre>
        </div>
      )}

      {/* Sensors Table */}
      <div className="overflow-x-auto rounded border border-slate-800 bg-[#0b0f19]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px] font-semibold uppercase">
              <th className="p-2.5">Node Name</th>
              <th className="p-2.5">Location</th>
              <th className="p-2.5">IP Address</th>
              <th className="p-2.5">Status</th>
              <th className="p-2.5">Security Protocol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {sensors.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-slate-500">
                  No remote sensors registered.
                </td>
              </tr>
            ) : (
              sensors.map((sensor) => (
                <tr key={sensor.id} className="hover:bg-slate-800/40">
                  <td className="p-2.5 font-medium text-slate-200">{sensor.name}</td>
                  <td className="p-2.5 text-slate-400">{sensor.location}</td>
                  <td className="p-2.5 font-mono text-sky-400">{sensor.ip}</td>
                  <td className="p-2.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                      ● ONLINE
                    </span>
                  </td>
                  <td className="p-2.5 text-slate-400 font-mono text-[11px]">mTLS 1.3 / ECDSA</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
