import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CountryThreat } from '../../types';
import { Globe, ShieldAlert, Layers } from 'lucide-react';

interface ThreatMapTabProps {
  threats: CountryThreat[];
}

export const ThreatMapTab: React.FC<ThreatMapTabProps> = React.memo(({ threats }) => {
  const [selectedCountry, setSelectedCountry] = useState<CountryThreat | null>(null);

  const attackVectorMap: Record<string, number> = {};
  threats.forEach((t) => {
    attackVectorMap[t.attackType] = (attackVectorMap[t.attackType] || 0) + t.attackCount;
  });
  const vectorData = Object.entries(attackVectorMap).map(([type, count]) => ({ type, count }));

  const severityMap: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  threats.forEach((t) => {
    severityMap[t.severity] = (severityMap[t.severity] || 0) + t.attackCount;
  });
  const severityData = [
    { name: 'CRITICAL', value: severityMap.CRITICAL, color: '#ef4444' },
    { name: 'HIGH', value: severityMap.HIGH, color: '#f97316' },
    { name: 'MEDIUM', value: severityMap.MEDIUM, color: '#f59e0b' },
    { name: 'LOW', value: severityMap.LOW, color: '#38bdf8' }
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-4 text-xs">
      {/* Global Threat Map Canvas */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-blue-400" />
            <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Geographic Attack Origin & Threat Clusters
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">GeoIP Correlation Engine</span>
        </div>

        {/* Global Map Canvas */}
        <div className="relative h-96 w-full rounded-md border border-slate-800 bg-[#0b0f19] overflow-hidden">
          <MapContainer center={[20, 0]} zoom={2} style={{ height: '100%', width: '100%', background: '#0b0f19' }} zoomControl={false}>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            {threats.map((t) => (
              <CircleMarker
                key={t.countryCode}
                center={[t.lat || 0, t.lng || 0]}
                radius={Math.max(6, Math.min(t.attackCount / 6, 22))}
                fillColor={
                  t.severity === 'CRITICAL' ? '#ef4444' :
                  t.severity === 'HIGH' ? '#f97316' :
                  t.severity === 'MEDIUM' ? '#f59e0b' : '#38bdf8'
                }
                color="#0f172a"
                weight={2}
                opacity={1}
                fillOpacity={0.85}
                eventHandlers={{
                  click: () => setSelectedCountry(t),
                }}
              >
                <Popup>
                  <div className="text-slate-900 font-sans p-1 min-w-[140px]">
                    <div className="font-bold text-xs border-b border-slate-200 pb-1 mb-1">{t.country} ({t.countryCode})</div>
                    <div className="text-[11px] mt-0.5">Severity: <span className="font-semibold text-rose-600">{t.severity}</span></div>
                    <div className="text-[11px] mt-0.5">Events: <span className="font-mono font-semibold">{t.attackCount}</span></div>
                    <div className="text-[11px] mt-0.5">Vector: <span className="text-slate-700">{t.attackType}</span></div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Grid: Vectors & Severity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Attack Vectors */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                Top Attack Vectors & Tactics
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Distribution</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vectorData} layout="vertical">
                <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis dataKey="type" type="category" stroke="#64748b" fontSize={10} width={130} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Breakdown */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-400" />
              <h3 className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                Severity Ratio
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Triage</span>
          </div>
          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0', borderRadius: '6px', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
});
