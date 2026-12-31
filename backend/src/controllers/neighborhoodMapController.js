import { NeighborhoodPlace, PLACE_CATEGORIES } from '../models/NeighborhoodPlaceModel.js';
import { Business } from '../models/BusinessModels.js';
import { TransportRoute, TransportStop } from '../models/TransportModels.js';
import { handle, fail } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

// Order matters: "hospital" is checked before the others
const BUSINESS_MATCH = [
  ['hospital', /hospital|হাসপাতাল/i],
  ['clinic', /clinic|diagnostic|ক্লিনিক/i],
  ['pharmacy', /pharmacy|medicine|ফার্মেসি/i],
  ['school', /school|college|madrasa|স্কুল/i],
  ['mosque', /mosque|masjid|মসজিদ/i],
  ['market', /market|bazar|bazaar|বাজার/i],
  ['park', /\bpark\b|পার্ক/i]
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasPoint = (p) => Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude);
const toPlace = (doc, category, source) => ({
  _id: doc._id,
  name: doc.name,
  category,
  source,
  address: doc.address || '',
  location: doc.location,
  slug: doc.slug
});

// Existing businesses and stops are matched by the neighborhood's area name
async function reusedPlaces(areaName) {
  if (!areaName) return [];
  const area = new RegExp(`^${escapeRegex(areaName)}$`, 'i');
  const activeRoutes = await TransportRoute.find({ isActive: true }).distinct('_id');
  const [businesses, stops] = await Promise.all([
    Business.find({ area, isActive: true, verificationStatus: 'verified', archivedAt: null })
      .select('name slug category subCategory address location').limit(200).lean(),
    TransportStop.find({ area, route: { $in: activeRoutes } })
      .select('name address location').limit(200).lean()
  ]);

  const fromBusiness = businesses.filter((b) => hasPoint(b.location)).map((b) => {
    const text = `${b.category} ${b.subCategory || ''}`;
    const match = BUSINESS_MATCH.find(([, regex]) => regex.test(text));
    return match && toPlace(b, match[0], 'business');
  }).filter(Boolean);

  // The same stop can belong to several routes, so keep one per name
  const unique = new Map(stops.filter((s) => hasPoint(s.location)).map((s) => [s.name.toLowerCase(), s]));
  return [...fromBusiness, ...[...unique.values()].map((s) => toPlace(s, 'transport', 'transport'))];
}

export const getMap = handle(async (req, res) => {
  await req.neighborhood.populate('area', 'name center');
  const { area } = req.neighborhood;
  const own = await NeighborhoodPlace.find({ neighborhood: req.neighborhood._id })
    .select('name category address location').sort({ name: 1 }).limit(300).lean();
  const reused = await reusedPlaces(area?.name);

  res.json({
    success: true,
    data: {
      // Only an approximate center; there is no boundary data
      center: hasPoint(area?.center) ? area.center : null,
      categories: PLACE_CATEGORIES,
      places: [...own.map((p) => toPlace(p, p.category, 'admin')), ...reused],
      canManage: req.access.isAdmin
    }
  });
});

function readInput(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
  const latitude = num(body.latitude);
  const longitude = num(body.longitude);

  if (name.length < 2 || name.length > 140) return { error: 'Name must be 2-140 characters.' };
  if (address.length > 300) return { error: 'Address is too long.' };
  if (!PLACE_CATEGORIES.includes(body.category)) return { error: 'Choose a valid category.' };
  if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) {
    return { error: 'Enter a valid latitude and longitude.' };
  }
  return { data: { name, address, category: body.category, location: { latitude, longitude } } };
}

export const createPlace = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can manage the map.');
  const { data, error } = readInput(req.body);
  if (error) return fail(res, 400, error);
  const place = await NeighborhoodPlace.create({
    ...data, neighborhood: req.neighborhood._id, createdBy: req.user._id
  });
  res.status(201).json({ success: true, data: place });
});

export const updatePlace = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can manage the map.');
  const { placeId } = req.params;
  if (!isValidObjectId(placeId)) return fail(res, 400, 'Invalid place ID.');
  const { data, error } = readInput(req.body);
  if (error) return fail(res, 400, error);
  // Filtering by neighborhood stops an admin from editing another area's place
  const place = await NeighborhoodPlace.findOneAndUpdate(
    { _id: placeId, neighborhood: req.neighborhood._id },
    data,
    { new: true, runValidators: true }
  );
  if (!place) return fail(res, 404, 'Place not found.');
  res.json({ success: true, data: place });
});

export const deletePlace = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can manage the map.');
  const { placeId } = req.params;
  if (!isValidObjectId(placeId)) return fail(res, 400, 'Invalid place ID.');
  // Filtering by neighborhood stops an admin from deleting another area's place
  const place = await NeighborhoodPlace.findOneAndDelete({ _id: placeId, neighborhood: req.neighborhood._id });
  if (!place) return fail(res, 404, 'Place not found.');
  res.json({ success: true });
});