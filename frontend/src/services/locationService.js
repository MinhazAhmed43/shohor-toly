import axios from 'axios';
import apiClient from '../api/apiClient';
import { MAP_CATEGORIES, NARAYANGANJ_CENTER } from '../utils/geoUtils';
import {
  getAllBusinesses,
  CATEGORY_TO_MAP_ID,
  normalizeApiBusiness
} from './businessService';

const osmCache = new Map();

export async function fetchMappedBusinessesFromApi() {
  try {
    const [bizRes, placesRes] = await Promise.all([
      apiClient.get('/businesses', { params: { limit: 50 } }),
      apiClient.get('/places')
    ]);

    const mappedBusinesses = (bizRes.data || [])
      .map(normalizeApiBusiness)
      .filter((biz) => typeof biz.latitude === 'number' && typeof biz.longitude === 'number')
      .map((biz) => {
        const firstOpenSlot = Array.isArray(biz.openingHours)
          ? biz.openingHours.find((s) => !s.isClosed)
          : null;

        return {
          id: biz.id,
          businessId: biz.id,
          slug: biz.slug,
          name: biz.name,
          category: CATEGORY_TO_MAP_ID[biz.categoryId] || 'services',
          categoryLabel: biz.category,
          area: biz.area,
          address: `${biz.address}, ${biz.area}`,
          latitude: biz.latitude,
          longitude: biz.longitude,
          phone: biz.phone || null,
          openingHours: firstOpenSlot
            ? `${firstOpenSlot.day}: ${firstOpenSlot.open} – ${firstOpenSlot.close}`
            : null,
          rating: biz.rating || null,
          source: `MongoDB Directory (${biz.verificationStatus})`,
          verificationStatus: biz.verificationStatus,
          lastVerifiedAt: biz.updatedAt,
          description: biz.description
        };
      });

    const mappedPlaces = (placesRes.data || [])
      .filter((p) => p.location?.latitude && p.location?.longitude)
      .map((p) => ({
        id: p._id,
        name: p.name,
        category: p.category || 'services',
        categoryLabel: p.category,
        area: p.area || 'Narayanganj',
        address: p.address || 'Narayanganj',
        latitude: p.location.latitude,
        longitude: p.location.longitude,
        phone: null,
        openingHours: null,
        rating: null,
        source: `MongoDB Place (${p.source})`,
        verificationStatus: p.isVerified ? 'Verified' : 'Demo Landmark',
        lastVerifiedAt: null,
        description: p.description || ''
      }));

    return [...mappedBusinesses, ...mappedPlaces];
  } catch {
    // Graceful local fallback if backend is offline
    return getAllBusinesses()
      .filter((biz) => typeof biz.latitude === 'number' && typeof biz.longitude === 'number')
      .map((biz) => ({
        id: biz.id,
        businessId: biz.id,
        slug: biz.slug,
        name: biz.name,
        category: CATEGORY_TO_MAP_ID[biz.categoryId] || 'services',
        categoryLabel: biz.category,
        area: biz.area,
        address: `${biz.address}, ${biz.area}`,
        latitude: biz.latitude,
        longitude: biz.longitude,
        phone: biz.phone || null,
        openingHours: null,
        rating: biz.rating || null,
        source: 'Local Fallback (Demo)',
        verificationStatus: biz.verificationStatus,
        lastVerifiedAt: biz.updatedAt,
        description: biz.description
      }));
  }
}

export async function fetchOsmPlacesByCategory(
  categoryId,
  center = NARAYANGANJ_CENTER,
  radiusMeters = 4500
) {
  const catConfig = MAP_CATEGORIES.find((c) => c.id === categoryId);
  if (!catConfig || !catConfig.osmTag) return [];

  const cacheKey = `${categoryId}_${center.lat.toFixed(2)}_${center.lng.toFixed(2)}_${radiusMeters}`;
  if (osmCache.has(cacheKey)) return osmCache.get(cacheKey);

  const query = `
    [out:json][timeout:12];
    (
      node${catConfig.osmTag}(around:${radiusMeters},${center.lat},${center.lng});
      way${catConfig.osmTag}(around:${radiusMeters},${center.lat},${center.lng});
    );
    out center 25;
  `;

  try {
    const response = await axios.post(
      'https://overpass-api.de/api/interpreter',
      `data=${encodeURIComponent(query)}`,
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 12000
      }
    );

    const elements = response.data?.elements || [];
    const seenNames = new Set();

    const normalized = elements
      .map((el) => {
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        const tags = el.tags || {};
        const name = tags.name || tags['name:en'] || tags['name:bn'];

        if (!lat || !lng || !name) return null;
        const dedupeKey = `${name.toLowerCase()}_${lat.toFixed(4)}`;
        if (seenNames.has(dedupeKey)) return null;
        seenNames.add(dedupeKey);

        const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(
          Boolean
        );

        return {
          id: `osm-${el.type}-${el.id}`,
          name,
          category: categoryId,
          categoryLabel: catConfig.label,
          area: tags['addr:suburb'] || 'Narayanganj (OSM)',
          address: addressParts.length
            ? addressParts.join(', ')
            : 'Address not tagged in OpenStreetMap',
          latitude: lat,
          longitude: lng,
          phone: tags.phone || tags['contact:phone'] || null,
          openingHours: tags.opening_hours || null,
          rating: null,
          source: 'OpenStreetMap',
          verificationStatus: 'Community Map Data',
          lastVerifiedAt: null,
          description: tags.description || `OpenStreetMap ${catConfig.label} point of interest.`
        };
      })
      .filter(Boolean);

    osmCache.set(cacheKey, normalized);
    return normalized;
  } catch {
    throw new Error('OpenStreetMap Overpass service is temporarily busy. Showing database records.');
  }
}

export async function getExploreLocations({
  category = 'all',
  includeOsm = true,
  center = NARAYANGANJ_CENTER
}) {
  let places = await fetchMappedBusinessesFromApi();
  let osmWarning = null;

  if (includeOsm && category !== 'all' && category !== 'services') {
    try {
      const osmItems = await fetchOsmPlacesByCategory(category, center);
      places = [...places, ...osmItems];
    } catch (err) {
      osmWarning = err.message;
    }
  }

  return { places, osmWarning };
}