// FILE: frontend/src/components/map/PointMap.jsx (NEW)
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export default function PointMap({ location }) {
  const { latitude, longitude } = location || {};
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const point = [latitude, longitude];

  return (
    <div className="relative z-0 h-64 rounded-xl overflow-hidden border border-slate-200">
      <MapContainer key={point.join()} center={point} zoom={15} scrollWheelZoom={false} style={{ height: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <CircleMarker center={point} radius={9} pathOptions={{ color: '#2563EB', fillOpacity: 0.8 }} />
      </MapContainer>
    </div>
  );
}