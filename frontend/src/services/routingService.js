import axios from 'axios';

/**
 * Task 11: Open Source Routing Machine (OSRM) public demo API integration.
 * Supports 'driving' and 'foot' profiles without inventing road distances or durations.
 */
export async function fetchOsrmRoute({ start, end, profile = 'driving' }) {
  if (!start || !end) {
    throw new Error('Please select both starting point and destination.');
  }

  const osrmProfile = profile === 'walking' ? 'foot' : 'driving';
  const url = `https://router.project-osrm.org/route/v1/${osrmProfile}/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;

  try {
    const res = await axios.get(url, { timeout: 10000 });
    const route = res.data?.routes?.[0];

    if (!route || !route.geometry?.coordinates) {
      throw new Error('No road route returned by routing service.');
    }

    // Convert GeoJSON [lng, lat] pairs to Leaflet [lat, lng] pairs
    const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

    return {
      coordinates,
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMins: Math.max(1, Math.round(route.duration / 60)),
      profile: osrmProfile,
      source: 'OSRM Open Routing'
    };
  } catch {
    throw new Error('Road routing service is currently unavailable. Please try again shortly.');
  }
}