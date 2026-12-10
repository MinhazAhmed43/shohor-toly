// Narayanganj City Center Coordinates (Chashara / Central Narayanganj)
export const NARAYANGANJ_CENTER = {
  lat: 23.6238,
  lng: 90.5000
};

export const AREA_COORDINATES = {
  'All Narayanganj': { lat: 23.6238, lng: 90.5000, zoom: 13 },
  Chashara: { lat: 23.6226, lng: 90.4998, zoom: 15 },
  Khanpur: { lat: 23.6285, lng: 90.5032, zoom: 15 },
  Fatullah: { lat: 23.6485, lng: 90.4832, zoom: 14 },
  Siddhirganj: { lat: 23.6815, lng: 90.5175, zoom: 14 },
  Bandar: { lat: 23.6145, lng: 90.5160, zoom: 14 },
  Signboard: { lat: 23.6942, lng: 90.4848, zoom: 15 },
  'Cultivation / Missionpara': { lat: 23.6205, lng: 90.4955, zoom: 15 }
};

// Task 4: All 13 Required Location Categories with distinct colors & OSM tags
export const MAP_CATEGORIES = [
  { id: 'restaurants', label: 'Restaurants', color: '#EA580C', osmTag: '["amenity"="restaurant"]' },
  { id: 'shopping', label: 'Shopping', color: '#9333EA', osmTag: '["shop"~"mall|clothes|department_store"]' },
  { id: 'hospitals', label: 'Hospitals', color: '#DC2626', osmTag: '["amenity"="hospital"]' },
  { id: 'pharmacies', label: 'Pharmacies', color: '#16A34A', osmTag: '["amenity"="pharmacy"]' },
  { id: 'banks', label: 'Banks', color: '#0284C7', osmTag: '["amenity"="bank"]' },
  { id: 'atms', label: 'ATMs', color: '#0891B2', osmTag: '["amenity"="atm"]' },
  { id: 'education', label: 'Education', color: '#2563EB', osmTag: '["amenity"~"school|college|university"]' },
  { id: 'grocery', label: 'Grocery', color: '#65A30D', osmTag: '["shop"~"supermarket|convenience"]' },
  { id: 'parks', label: 'Parks', color: '#059669', osmTag: '["leisure"="park"]' },
  { id: 'attractions', label: 'Tourist Attractions', color: '#D97706', osmTag: '["tourism"~"attraction|museum|viewpoint"]' },
  { id: 'police', label: 'Police Stations', color: '#1D4ED8', osmTag: '["amenity"="police"]' },
  { id: 'transport', label: 'Transport Terminals', color: '#4F46E5', osmTag: '["public_transport"="station"]' },
  { id: 'services', label: 'Other Services', color: '#475569', osmTag: null }
];

/**
 * Haversine formula to compute straight-line geographic distance in Kilometers.
 * Never treated as road driving distance.
 */
export function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number'
  ) {
    return null;
  }

  const R = 6371; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function formatDistance(km) {
  if (km === null || km === undefined) return null;
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}