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
  CartesianGrid
} from 'recharts';
import { SystemMetric } from '../../types';
import { Activity, Database, Cpu, Network, ShieldCheck } from 'lucide-react';

interface SystemAnalyticsTabProps {
  metrics: SystemMetric[];
}

export const SystemAnalyticsTab: React.FC<SystemAnalyticsTabProps> = React.memo(({ metrics }) => {
  return (
    <div className="space-y-4 text-xs">
      {/* Top Grid: CPU/RAM & Network Throughput */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CPU vs RAM Trajectory */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-blue-400" />
              <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                Processor & Memory Trajectory
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Live Telemetry</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Line type="monotone" dataKey="cpu" name="CPU %" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="ram" name="Memory %" stroke="#0ea5e9" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Network Throughput */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-emerald-400" />
              <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                Network Ingress vs Egress (MB/s)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Real-time IO</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="netIn" name="Ingress (MB)" fill="#10b981" radius={[2, 2, 0, 0]} />
                <Bar dataKey="netOut" name="Egress (MB)" fill="#6366f1" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Disk I/O & Connection Dynamics */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Storage IOPS & Connection Dynamics
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Sensor Ingestion Load</span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metrics}>
              <defs>
                <linearGradient id="colorConnections" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Area type="monotone" dataKey="connections" name="Socket Count" stroke="#3b82f6" fillOpacity={1} fill="url(#colorConnections)" />
              <Line type="monotone" dataKey="disk" name="Disk I/O %" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
});
