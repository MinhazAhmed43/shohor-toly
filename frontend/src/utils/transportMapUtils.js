import L from 'leaflet';

// Narayanganj city centre (used when a stop has no location yet)
export const DEFAULT_MAP_CENTER = { lat: 23.6238, lng: 90.5 };

export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

// True only when the stop has a real latitude AND longitude
export function hasCoordinates(stop) {
  const lat = stop?.location?.latitude;
  const lng = stop?.location?.longitude;
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}

const iconCache = new Map();

// Round numbered pin (the number is the stop order)
export function createNumberedIcon(label, color = '#2563EB') {
  const text = String(label);
  const key = `${text}_${color}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const icon = L.divIcon({
    className: 'shohor-stop-pin',
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:3px solid #ffffff;color:#ffffff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(15,23,42,0.35);">${text}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16]
  });

  iconCache.set(key, icon);
  return icon;
}

// Teardrop pin used for the location being chosen in the admin form
export function createPickerIcon() {
  const key = 'picker';
  if (iconCache.has(key)) return iconCache.get(key);

  const icon = L.divIcon({
    className: 'shohor-picker-pin',
    html: '<div style="width:30px;height:30px;background:#EF4444;border:3px solid #ffffff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(15,23,42,0.4);"></div>',
    iconSize: [30, 30],
    iconAnchor: [15, 30]
  });

  iconCache.set(key, icon);
  return icon;
}

// Same colours everywhere: Bus blue, Train green, Launch amber
export const ROUTE_TYPE_COLORS = {
  bus: '#2563EB',
  train: '#16A34A',
  launch: '#F59E0B'
};

// Straight-line distance between two [lat, lng] points, in kilometres
export function haversineKm(a, b) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

// Total length of a path made of [lat, lng] points joined in order
export function pathLengthKm(positions) {
  let total = 0;
  for (let i = 1; i < positions.length; i += 1) {
    total += haversineKm(positions[i - 1], positions[i]);
  }
  return total;
}

export function formatKm(km) {
  if (!Number.isFinite(km)) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}