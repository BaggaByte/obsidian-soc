import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CountryThreat } from '../../types';
import { Globe, ShieldAlert, PieChart as PieIcon } from 'lucide-react';

interface ThreatMapTabProps {
  threats: CountryThreat[];
}

export const ThreatMapTab: React.FC<ThreatMapTabProps> = React.memo( ({ threats }) => {
  const [selectedCountry, setSelectedCountry] = useState<CountryThreat | null>(null);

  // Top attack vectors
  const attackVectorMap: Record<string, number> = {};
  threats.forEach((t) => {
    attackVectorMap[t.attackType] = (attackVectorMap[t.attackType] || 0) + t.attackCount;
  });
  const vectorData = Object.entries(attackVectorMap).map(([type, count]) => ({ type, count }));

  // Severity breakdown
  const severityMap: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  threats.forEach((t) => {
    severityMap[t.severity] = (severityMap[t.severity] || 0) + t.attackCount;
  });
  const severityData = [
    { name: 'CRITICAL', value: severityMap.CRITICAL, color: '#ff4757' },
    { name: 'HIGH', value: severityMap.HIGH, color: '#ffa502' },
    { name: 'MEDIUM', value: severityMap.MEDIUM, color: '#1e90ff' },
    { name: 'LOW', value: severityMap.LOW, color: '#00ff9d' }
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-6">
      {/* Global Threat Map Canvas */}
      <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2">
          <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
            <Globe className="h-4 w-4" /> Global Threat Origin Distribution (Last 24h)
          </h3>
          <span className="text-[10px] text-[#00ff9daa] font-mono">GeoIP Telemetry Engine</span>
        </div>

        {/* Real Global Map Canvas */}
        <div className="relative h-96 w-full rounded border border-[#00ff9d22] bg-[#0d141f] overflow-hidden flex flex-col justify-between z-0">
          <MapContainer center={[20, 0]} zoom={2} style={{ height: '100%', width: '100%', background: '#0a0e17' }} zoomControl={false}>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            {threats.map((t) => (
              <CircleMarker
                key={t.countryCode}
                center={[t.lat || 0, t.lng || 0]}
                radius={Math.max(5, Math.min(t.attackCount / 8, 25))}
                fillColor={
                  t.severity === 'CRITICAL' ? '#ff4757' :
                  t.severity === 'HIGH' ? '#ffa502' :
                  t.severity === 'MEDIUM' ? '#1e90ff' : '#00ff9d'
                }
                color="#1a2332"
                weight={2}
                opacity={1}
                fillOpacity={0.8}
                eventHandlers={{
                  click: () => setSelectedCountry(t),
                }}
              >
                <Popup>
                  <div className="text-gray-900 font-bold min-w-[120px]">
                    <div className="border-b border-gray-300 pb-1 mb-1 text-sm">{t.country} ({t.countryCode})</div>
                    <div className="text-xs mt-1">Severity: <span className="font-mono text-red-600">{t.severity}</span></div>
                    <div className="text-xs mt-1">Attacks: <span className="font-mono">{t.attackCount}</span></div>
                    <div className="text-xs mt-1">Vector: <span className="font-mono">{t.attackType}</span></div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Grid: Attack Vectors & Severity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Attack Vectors */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
          <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#ff4757]" /> Top Attack Vectors
            </h3>
            <span className="text-[10px] text-[#00ff9daa] font-mono">Incident Frequency</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vectorData} layout="vertical">
                <XAxis type="number" stroke="#00ff9daa" fontSize={10} />
                <YAxis dataKey="type" type="category" stroke="#00ff9daa" fontSize={10} width={120} />
                <Tooltip contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#ff4757" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="rounded-lg border border-[#00ff9d33] bg-[#0f1419] p-4 shadow-md">
          <div className="flex items-center justify-between border-b border-[#00ff9d22] pb-2 mb-4">
            <h3 className="text-xs font-bold uppercase text-[#00ff9d] tracking-wider flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-[#ffa502]" /> Severity Distribution
            </h3>
            <span className="text-[10px] text-[#00ff9daa] font-mono">Risk Ratio</span>
          </div>
          <div className="h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1a2332', borderColor: '#00ff9d', color: '#00ff9d', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
});
