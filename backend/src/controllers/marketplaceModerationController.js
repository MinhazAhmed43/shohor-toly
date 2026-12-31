import {
  MarketplaceListing, MarketplaceReport,
  LISTING_STATUSES, LISTING_TYPES, MARKETPLACE_REPORT_STATUSES
} from '../models/MarketplaceModels.js';
import { NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { Notification } from '../models/NotificationModel.js';
import { User } from '../models/CoreModels.js';
import { publicOwnerStages } from '../services/marketplaceAccess.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const PERSON = 'name profileImage';
const HOOD = { path: 'neighborhood', select: 'name slug ward' };
const OPEN = ['pending', 'reviewing'];

// null = main admin (everything), [] = not a moderator, else the local admin's neighborhoods
async function moderatorScope(user) {
  if (user.role === 'admin') return null;
  return NeighborhoodMembership.find({
    user: user._id, status: 'approved', membershipRole: 'local_admin'
  }).distinct('neighborhood');
}

const inScope = (scope, neighborhoodId) =>
  scope === null || scope.some((id) => String(id) === String(neighborhoodId));

// Query filter that can never go outside the moderator's neighborhoods
function scopedFilter(scope, requested) {
  if (typeof requested === 'string' && requested) {
    if (!isValidObjectId(requested) || !inScope(scope, requested)) return null;
    return { neighborhood: requested };
  }
  return scope === null ? {} : { neighborhood: { $in: scope } };
}

const send = (recipients, type, title, listing) =>
  recipients.length && Notification.insertMany(recipients.map((recipient) => ({
    recipient,
    type,
    title: title.slice(0, 160),
    message: `${title}: ${listing.title}`.slice(0, 1000),
    relatedNeighborhood: listing.neighborhood,
    relatedListing: listing._id
  })));

async function notifyModerators(listing) {
  const [locals, mains] = await Promise.all([
    NeighborhoodMembership.find({
      neighborhood: listing.neighborhood, status: 'approved', membershipRole: 'local_admin'
    }).distinct('user'),
    User.find({ role: 'admin', isActive: true }).distinct('_id')
  ]);
  const skip = String(listing.owner);
  const ids = [...new Set([...locals, ...mains].map(String))].filter((id) => id !== skip);
  await send(ids, 'marketplace_report', 'New marketplace report', listing);
}

export const createReport = handle(async (req, res) => {
  const { listingId } = req.params;
  const listing = isValidObjectId(listingId) ? await MarketplaceListing.findById(listingId) : null;
  const visible = listing && ['active', 'sold'].includes(listing.status) && (await MarketplaceListing.aggregate([
    { $match: { _id: listing._id } },
    ...publicOwnerStages()
  ])).length > 0;
  if (!visible) return fail(res, 404, 'Listing not found.');
  if (String(listing.owner) === String(req.user._id)) return fail(res, 400, 'You cannot report your own listing.');

  // Admins are told once per listing, not for every new report
  const alreadyOpen = await MarketplaceReport.exists({ listing: listing._id, status: { $in: OPEN } });
  try {
    await MarketplaceReport.create({
      listing: listing._id,
      neighborhood: listing.neighborhood,
      seller: listing.owner,
      reporter: req.user._id,
      titleSnapshot: listing.title,
      reason: req.body.reason,
      details: req.body.details
    });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, 'You have already reported this listing.');
    throw err;
  }
  if (!alreadyOpen) await notifyModerators(listing);
  res.status(201).json({ success: true, message: 'Report received.' });
});

export const listReports = handle(async (req, res) => {
  const scope = await moderatorScope(req.user);
  if (scope && !scope.length) return fail(res, 403, 'You are not a marketplace moderator.');
  const filter = scopedFilter(scope, req.query.neighborhood);
  if (!filter) return fail(res, 403, 'You cannot moderate this neighborhood.');
  if (MARKETPLACE_REPORT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (scope) filter.seller = { $ne: req.user._id }; // nobody reviews reports about themselves

  res.json(await paginate(MarketplaceReport, filter, req.query, {
    populate: [
      { path: 'listing', select: 'title type status price images removedByRole' },
      { path: 'seller', select: PERSON },
      { path: 'reporter', select: PERSON },
      HOOD
    ]
  }));
});

async function closeReports(listing, moderator, note) {
  const filter = { listing: listing._id, status: { $in: OPEN } };
  const reporters = await MarketplaceReport.find(filter).distinct('reporter');
  await MarketplaceReport.updateMany(filter, {
    $set: { status: 'resolved', reviewedBy: moderator._id, reviewedAt: new Date() },
    $push: { history: { status: 'resolved', action: 'remove', by: moderator._id, note, at: new Date() } }
  });
  await send(reporters, 'marketplace_report', 'A listing you reported was removed', listing);
}

async function removeListing(listing, moderator, note, reportId) {
  listing.set({
    statusBeforeRemoval: listing.status,
    status: 'removed',
    removedBy: moderator._id,
    removedByRole: 'admin',
    removedAt: new Date()
  });
  listing.moderationHistory.push({ action: 'remove', by: moderator._id, note, report: reportId || null });
  await listing.save({ validateModifiedOnly: true }); // old data must not block a removal
  await send([listing.owner], 'marketplace_moderation', `Your listing was removed (${note})`, listing);
  await closeReports(listing, moderator, note);
}

export const reviewReport = handle(async (req, res) => {
  const scope = await moderatorScope(req.user);
  const report = isValidObjectId(req.params.reportId)
    ? await MarketplaceReport.findById(req.params.reportId)
    : null;
  // same answer for "missing" and "not yours", so IDs cannot be probed
  if (!report || !inScope(scope, report.neighborhood)) return fail(res, 404, 'Report not found.');
  if (scope && String(report.seller) === String(req.user._id)) {
    return fail(res, 403, 'You cannot review a report about your own listing.');
  }
  if (!OPEN.includes(report.status)) return fail(res, 409, 'This report is already closed.');

  const { action } = req.body;
  const note = req.body.note || '';
  if (action === 'remove') {
    if (!note) return fail(res, 400, 'Write the reason for removal.');
    const listing = await MarketplaceListing.findById(report.listing).select('+moderationHistory');
    if (!listing || listing.status === 'removed') {
      return fail(res, 409, 'This listing is already removed. Resolve or dismiss the report.');
    }
    await removeListing(listing, req.user, note, report._id); // also resolves this report
    return res.json({ success: true, message: 'Listing removed and report resolved.' });
  }

  const status = { review: 'reviewing', resolve: 'resolved', dismiss: 'dismissed' }[action];
  report.set({ status, reviewedBy: req.user._id, reviewedAt: new Date() });
  report.history.push({ status, action, by: req.user._id, note });
  await report.save();
  res.json({ success: true, data: report });
});

export const listModerationListings = handle(async (req, res) => {
  const scope = await moderatorScope(req.user);
  if (scope && !scope.length) return fail(res, 403, 'You are not a marketplace moderator.');
  const filter = scopedFilter(scope, req.query.neighborhood);
  if (!filter) return fail(res, 403, 'You cannot moderate this neighborhood.');
  const { status, type, search } = req.query;
  if (LISTING_STATUSES.includes(status)) filter.status = status;
  if (LISTING_TYPES.includes(type)) filter.type = type;
  if (typeof search === 'string' && search.trim()) {
    const safe = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: safe, $options: 'i' };
  }
  res.json(await paginate(MarketplaceListing, filter, req.query, {
    populate: [{ path: 'owner', select: PERSON }, HOOD],
    select: '+moderationHistory'
  }));
});

export const moderateListing = handle(async (req, res) => {
  const scope = await moderatorScope(req.user);
  const { listingId } = req.params;
  const listing = isValidObjectId(listingId)
    ? await MarketplaceListing.findById(listingId).select('+moderationHistory')
    : null;
  if (!listing || !inScope(scope, listing.neighborhood)) return fail(res, 404, 'Listing not found.');
  if (scope && String(listing.owner) === String(req.user._id)) {
    return fail(res, 403, 'You cannot moderate your own listing.');
  }

  const { action } = req.body;
  const note = req.body.note || '';
  if (action === 'remove') {
    if (!note) return fail(res, 400, 'Write the reason for removal.');
    if (listing.status === 'removed') return fail(res, 409, 'This listing is already removed.');
    await removeListing(listing, req.user, note);
    return res.json({ success: true, message: 'Listing removed.' });
  }

  if (listing.status !== 'removed' || listing.removedByRole !== 'admin') {
    return fail(res, 409, 'Only listings removed by a moderator can be restored.');
  }
  if (scope && await User.exists({ _id: listing.removedBy, role: 'admin' })) {
    return fail(res, 403, 'Only a main admin can restore this listing.');
  }
  listing.set({
    status: listing.statusBeforeRemoval || 'paused',
    removedBy: null,
    removedByRole: null,
    removedAt: null,
    statusBeforeRemoval: null
  });
  listing.moderationHistory.push({ action: 'restore', by: req.user._id, note });
  await listing.save({ validateModifiedOnly: true });
  await send([listing.owner], 'marketplace_moderation', 'Your listing was restored', listing);
  res.json({ success: true, message: 'Listing restored.' });
});