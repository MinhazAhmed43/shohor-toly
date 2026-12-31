import mongoose from 'mongoose';
import {
  MarketplaceListing, LISTING_TYPES, LISTING_STATUSES, PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES, PRODUCT_CONDITIONS, RENT_PERIODS
} from '../models/MarketplaceModels.js';
import '../models/CoreModels.js'; // registers User for populate()
import { canPostIn, isListingOwner, canModerate, publicOwnerStages } from '../services/marketplaceAccess.js';
import { canSendPrivate } from '../services/chatAccess.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const POPULATE = [
  { path: 'owner', select: 'name profileImage' }, // never phone, email or address
  { path: 'neighborhood', select: 'name slug ward' }
];
const HIDDEN = '-removedBy -statusBeforeRemoval';
const FIELDS = [
  'title', 'description', 'category', 'images', 'price', 'condition', 'rentPeriod',
  'isAvailable', 'availabilityNote', 'exchangeFor', 'serviceArea'
];
const CLOSED_MESSAGE = 'You can only do this while you are an approved member of this neighborhood.';

const pick = (source) =>
  Object.fromEntries(FIELDS.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const text = (value) => (typeof value === 'string' ? value.trim() : '');

const findListing = (id) => (isValidObjectId(id) ? MarketplaceListing.findById(id) : null);

// Owner's own listing that they have not deleted, else null
async function findOwn(req) {
  const listing = await findListing(req.params.listingId);
  if (!listing || !isListingOwner(req.user, listing)) return null;
  return listing.removedByRole === 'owner' ? null : listing;
}

export const options = (req, res) => res.json({
  success: true,
  data: {
    types: LISTING_TYPES,
    productCategories: PRODUCT_CATEGORIES,
    serviceCategories: SERVICE_CATEGORIES,
    conditions: PRODUCT_CONDITIONS,
    rentPeriods: RENT_PERIODS
  }
});

export const listListings = handle(async (req, res) => {
  const q = req.query;
  const filter = { status: 'active' }; // aggregate() does not convert types, so be exact

  const types = text(q.type).split(',').filter((t) => LISTING_TYPES.includes(t));
  if (types.length) filter.type = { $in: types };
  if (text(q.category)) filter.category = text(q.category);
  if (text(q.condition)) filter.condition = text(q.condition);
  for (const [param, field] of [['neighborhood', 'neighborhood'], ['seller', 'owner']]) {
    if (!text(q[param])) continue;
    if (!isValidObjectId(text(q[param]))) return fail(res, 400, `Invalid ${param} ID.`);
    filter[field] = new mongoose.Types.ObjectId(text(q[param]));
  }
  const price = {};
  for (const [param, op] of [['minPrice', '$gte'], ['maxPrice', '$lte']]) {
    const n = Number(text(q[param]) || NaN);
    if (Number.isFinite(n) && n >= 0) price[op] = n;
  }
  if (Object.keys(price).length) filter.price = price;
  const search = text(q.search).slice(0, 100);
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const sorts = {
    newest: { createdAt: -1, _id: -1 },
    price_low: { price: 1, _id: -1 },
    price_high: { price: -1, _id: -1 }
  };
  const sort = Object.hasOwn(sorts, text(q.sort)) ? sorts[text(q.sort)] : sorts.newest;
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || 12));

  const [result] = await MarketplaceListing.aggregate([
    { $match: filter },
    ...publicOwnerStages(),
    { $sort: sort },
    {
      $facet: {
        rows: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { _id: 1 } }],
        count: [{ $count: 'total' }]
      }
    }
  ]);
  const ids = result.rows.map((r) => r._id);
  const docs = await MarketplaceListing.find({ _id: { $in: ids } })
    .select(HIDDEN).populate(POPULATE).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const total = result.count[0]?.total || 0;

  res.json({
    success: true,
    data: ids.map((id) => byId.get(String(id))).filter(Boolean), // keep the sorted order
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

export const getListing = handle(async (req, res) => {
  const listing = await findListing(req.params.listingId)?.populate(POPULATE).lean();
  if (!listing) return fail(res, 404, 'Listing not found.');

  const isOwner = isListingOwner(req.user, listing);
  const isModerator = !isOwner && await canModerate(req.user, listing.neighborhood._id);
  if (listing.removedByRole === 'owner' && !isModerator) return fail(res, 404, 'Listing not found.');

  if (!isOwner && !isModerator) {
    const visible = ['active', 'sold'].includes(listing.status) && (await MarketplaceListing.aggregate([
      { $match: { _id: listing._id } },
      ...publicOwnerStages()
    ])).length > 0;
    if (!visible) return fail(res, 404, 'Listing not found.');
  }

  // Same rule as private chat: both must share an approved neighborhood, no block
  const canContact = Boolean(req.user) && !isOwner && listing.status === 'active'
    && await canSendPrivate(req.user, listing.owner._id);

  delete listing.removedBy;
  delete listing.statusBeforeRemoval;
  res.json({ success: true, data: { ...listing, isOwner, canContact } });
});

export const myListings = handle(async (req, res) => {
  const filter = { owner: req.user._id, removedByRole: { $ne: 'owner' } };
  const status = text(req.query.status);
  if (LISTING_STATUSES.includes(status)) filter.status = status;
  const type = text(req.query.type);
  if (LISTING_TYPES.includes(type)) filter.type = type;
  res.json(await paginate(MarketplaceListing, filter, req.query, { populate: POPULATE, select: HIDDEN }));
});

export const createListing = handle(async (req, res) => {
  const { neighborhood, type } = req.body;
  if (!(await canPostIn(req.user._id, neighborhood))) return fail(res, 403, CLOSED_MESSAGE);
  const listing = await MarketplaceListing.create({
    ...pick(req.body), type, neighborhood, owner: req.user._id // owner always comes from the token
  });
  res.status(201).json({ success: true, data: listing });
});

export const updateListing = handle(async (req, res) => {
  const listing = await findOwn(req);
  if (!listing) return fail(res, 404, 'Listing not found.');
  if (listing.status === 'removed') return fail(res, 403, 'This listing was removed by a moderator.');
  if (!(await canPostIn(req.user._id, listing.neighborhood))) return fail(res, 403, CLOSED_MESSAGE);
  listing.set(pick(req.body));
  await listing.save();
  res.json({ success: true, data: listing });
});

export const changeStatus = handle(async (req, res) => {
  const listing = await findOwn(req);
  if (!listing) return fail(res, 404, 'Listing not found.');
  if (listing.status === 'removed') return fail(res, 403, 'This listing was removed by a moderator.');
  const { status } = req.body;
  // Anyone who left may still pause or close, but not publish again
  if (status === 'active' && !(await canPostIn(req.user._id, listing.neighborhood))) {
    return fail(res, 403, CLOSED_MESSAGE);
  }
  listing.status = status;
  await listing.save(); // the model rejects "sold" for rent and service
  res.json({ success: true, data: listing });
});

// Soft delete, so reports and history are kept
export const deleteListing = handle(async (req, res) => {
  const listing = await findOwn(req);
  if (!listing) return fail(res, 404, 'Listing not found.');
  if (listing.status === 'removed') return fail(res, 403, 'This listing was removed by a moderator.');
  listing.set({
    statusBeforeRemoval: listing.status,
    status: 'removed',
    removedBy: req.user._id,
    removedByRole: 'owner',
    removedAt: new Date()
  });
  await listing.save();
  res.json({ success: true, message: 'Listing deleted.' });
});