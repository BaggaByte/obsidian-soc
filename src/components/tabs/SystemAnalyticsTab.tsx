import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid,
  ScatterChart,
  Scatter
} from 'recharts';
import { SystemMetric } from '../../types';
import { Activity, Search, ShieldCheck } from 'lucide-react';

interface SystemAnalyticsTabProps {
  metrics: SystemMetric[];
}

export const SystemAnalyticsTab: React.FC<SystemAnalyticsTabProps> = React.memo( ({ metrics }) => {
  const [algorithm, setAlgorithm] = useState('Z-Score');
  const [sensitivity, setSensitivity] = useState(0.7);
  const [realtimeAlerts, setRealtimeAlerts] = useState(true);

  // Compute Z-Score anomalies for CPU
  const cpuValues = metrics.map((m) => m.cpu);
  const meanCpu = cpuValues.reduce((a, b) => a + b, 0) / (cpuValues.length || 1);
  const variance = cpuValues.reduce((a, b) => a + Math.pow(b - meanCpu, 2), 0) / (cpuValues.length || 1);
  const stdCpu = Math.sqrt(variance) || 1;

  const anomalyData = metrics.map((m) => {
    const zScore = (m.cpu - meanCpu) / stdCpu;
    const isAnomaly = Math.abs(zScore) > 1.8;
    return {
      timestamp: m.timestamp,
      cpu: m.cpu,
      zScore: Number(zScore.toFixed(2)),
      type: isAnomaly ? 'Anomaly' : 'Normal',
      fill: isAnomaly ? '#ff4757' : '#00ff9d'
    };
  });

  const hasAnomalies = anomalyData.some((a) => a.type === 'Anomaly');

  return (
    <div className="space-y-6">
      {/* Grid 1: CPU/RAM & Network */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU vs RAM */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
          <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <Activity className="h-4 w-4" /> CPU vs RAM Trajectory
            </h3>
            <span className="text-[10px] text-[#00ff9daa] font-mono">Live Telemetry</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00ff9d22" />
                <XAxis dataKey="timestamp" stroke="#00ff9daa" fontSize={10} />
                <YAxis stroke="#00ff9daa" fontSize={10} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="cpu" name="CPU %" stroke="#00ff9d" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="ram" name="RAM %" stroke="#1e90ff" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Network Throughput */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
          <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <Activity className="h-4 w-4" /> Network Throughput (MB/s)
            </h3>
            <span className="text-[10px] text-[#00ff9daa] font-mono">Inbound vs Outbound</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00ff9d22" />
                <XAxis dataKey="timestamp" stroke="#00ff9daa" fontSize={10} />
                <YAxis stroke="#00ff9daa" fontSize={10} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="netIn" name="Inbound (MB)" fill="#00cec9" opacity={0.8} />
                <Bar dataKey="netOut" name="Outbound (MB)" fill="#fd79a8" opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grid 2: Disk & Connection Density */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider">
            💾 Disk I/O & Connection Density Trend
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">System Load Dynamics</span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metrics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#00ff9d22" />
              <XAxis dataKey="timestamp" stroke="#00ff9daa" fontSize={10} />
              <YAxis stroke="#00ff9daa" fontSize={10} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Area type="monotone" dataKey="disk" name="Disk %" stroke="#ffa502" fill="#ffa50233" />
              <Area type="monotone" dataKey="connections" name="Active Connections" stroke="#00ff9d" fill="#00ff9d22" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Section: Anomaly Detection */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Search className="h-4 w-4" /> 🔍 Statistical Anomaly Detection
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">AI Threat Engine</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
          <div className="lg:col-span-3 h-52 w-full">
            {hasAnomalies ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#00ff9d22" />
                  <XAxis dataKey="timestamp" stroke="#00ff9daa" fontSize={10} />
                  <YAxis dataKey="cpu" stroke="#00ff9daa" fontSize={10} name="CPU %" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }}
                    formatter={(val: any, name: any) => [val, name === 'cpu' ? 'CPU %' : name]}
                  />
                  <Scatter name="Anomalies" data={anomalyData} fill="#ff4757" />
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center border border-dashed border-[#00ff9d33] rounded bg-[#1a2332]/40 text-[#00ff9d] font-mono text-xs gap-2">
                <ShieldCheck className="h-5 w-5 text-[#00ff9d]" />
                <span>✓ No statistical anomalies detected in current window (Z-score &lt; 1.8)</span>
              </div>
            )}
          </div>

          <div className="rounded border border-[#00ff9d33] bg-[#1a2332]/60 p-3 space-y-3 font-mono text-xs">
            <div className="font-bold text-[#00ff9d] uppercase border-b border-[#00ff9d22] pb-1">
              Detection Settings
            </div>
            <div>
              <label className="text-[#00ff9daa] text-[10px] block mb-1">Algorithm</label>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#00ff9d44] text-[#00ff9d] rounded px-2 py-1 text-xs"
              >
                <option>Z-Score</option>
                <option>Isolation Forest</option>
                <option>Prophet</option>
                <option>LSTM Autoencoder</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between text-[#00ff9daa] text-[10px] mb-1">
                <span>Sensitivity</span>
                <span className="text-[#00ff9d]">{sensitivity}</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full accent-[#00ff9d]"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[#00ff9daa] text-[10px]">Real-time alerts</span>
              <button type="button"
                onClick={() => setRealtimeAlerts(!realtimeAlerts)}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  realtimeAlerts ? 'bg-[#00ff9d]' : 'bg-[#1a2332] border border-[#00ff9d33]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-[#0a0e17] transition-transform ${
                    realtimeAlerts ? 'transform translate-x-4' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
