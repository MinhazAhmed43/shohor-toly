import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { Notification } from '../models/NotificationModel.js';
import { User } from '../models/CoreModels.js'; // also registers Area for populate()
import { isValidObjectId } from '../middleware/securityMiddleware.js';

// ---------- Shared helpers (also used by neighborhoodAdminController) ----------

export const handle = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

export async function paginate(Model, filter, query, { populate, select, sort = { createdAt: -1 } } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));
  let finder = Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  if (select) finder = finder.select(select);
  if (populate) finder = finder.populate(populate);
  const [data, total] = await Promise.all([finder.lean(), Model.countDocuments(filter)]);
  return { success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function searchFilter(query) {
  const filter = {};
  if (typeof query.search === 'string' && query.search.trim()) {
    filter.name = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
  }
  if (typeof query.ward === 'string' && query.ward.trim()) filter.ward = query.ward.trim();
  return filter;
}

export async function notify(userIds, type, title, neighborhood) {
  if (!userIds.length) return;
  await Notification.insertMany(
    userIds.map((recipient) => ({
      recipient,
      type,
      title,
      message: `${title} (${neighborhood.name})`,
      relatedNeighborhood: neighborhood._id
    }))
  );
}

const areaName = { path: 'area', select: 'name' };
const findActive = (id) => Neighborhood.findOne({ _id: id, status: 'active' });
const findMine = (req) =>
  NeighborhoodMembership.findOne({ user: req.user._id, neighborhood: req.params.id });

// ---------- Public and resident endpoints ----------

export const listNeighborhoods = handle(async (req, res) => {
  const filter = { ...searchFilter(req.query), status: 'active' };
  const result = await paginate(Neighborhood, filter, req.query, { populate: areaName });
  const counts = await NeighborhoodMembership.aggregate([
    { $match: { neighborhood: { $in: result.data.map((n) => n._id) }, status: 'approved' } },
    { $group: { _id: '$neighborhood', total: { $sum: 1 } } }
  ]);
  const totals = new Map(counts.map((c) => [String(c._id), c.total]));
  result.data = result.data.map((n) => ({ ...n, verifiedMembers: totals.get(String(n._id)) || 0 }));
  res.json(result);
});

export const getNeighborhood = handle(async (req, res) => {
  const data = await Neighborhood.findOne({
    slug: req.params.slug.toLowerCase(),
    status: 'active'
  }).populate(areaName);
  if (!data) return fail(res, 404, 'Neighborhood not found.');
  res.json({ success: true, data });
});

export const myNeighborhoods = handle(async (req, res) => {
  const data = await NeighborhoodMembership.find({ user: req.user._id })
    .sort({ updatedAt: -1 })
    .populate('neighborhood', 'name slug ward status');
  res.json({ success: true, data });
});

export const myNotifications = handle(async (req, res) => {
  const data = await Notification.find({
    recipient: req.user._id,
    type: { $regex: '^(neighborhood|chat|marketplace)_' }
  }).sort({ createdAt: -1 }).limit(20);
  res.json({ success: true, data });
});

export const markNotificationsRead = handle(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, type: { $regex: '^(neighborhood|chat|marketplace)_' }, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.json({ success: true });
});

export const myMembership = handle(async (req, res) => {
  res.json({ success: true, data: await findMine(req) });
});

export const joinNeighborhood = handle(async (req, res) => {
  const neighborhood = await findActive(req.params.id);
  if (!neighborhood) return fail(res, 404, 'Neighborhood not found.');

  let membership = await findMine(req);
  if (membership && !['left', 'rejected'].includes(membership.status)) {
    return fail(res, 409, `Your membership is already ${membership.status}.`);
  }
  membership ||= new NeighborhoodMembership({ user: req.user._id, neighborhood: neighborhood._id });
  membership.set({
    status: 'pending',
    membershipRole: 'resident',
    requestedAt: new Date(),
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: '',
    verification: undefined
  });
  await membership.save();

  const admins = await NeighborhoodMembership.find({
    neighborhood: neighborhood._id,
    status: 'approved',
    membershipRole: 'local_admin'
  }).distinct('user');
  await notify(admins, 'neighborhood_request', 'New join request', neighborhood);
  res.status(201).json({ success: true, data: membership });
});

export const submitVerification = handle(async (req, res) => {
  const membership = await findMine(req);
  if (!membership || membership.status !== 'pending') {
    return fail(res, 409, 'You do not have a pending join request.');
  }
  const { proofType, method, note = '' } = req.body;
  membership.verification = { proofType, method, note, submittedAt: new Date() };
  await membership.save();
  res.json({ success: true, data: membership });
});

export const leaveNeighborhood = handle(async (req, res) => {
  const membership = await findMine(req);
  if (!membership || !['pending', 'approved'].includes(membership.status)) {
    return fail(res, 409, 'You are not a member of this neighborhood.');
  }
  membership.set({ status: 'left', membershipRole: 'resident' });
  await membership.save();
  res.json({ success: true, data: membership });
});

// Member directory: approved members only, hidden and inactive users are left out
export const listMembers = handle(async (req, res) => {
  const base = { neighborhood: req.neighborhood._id, status: 'approved', showInDirectory: { $ne: false } };
  const userFilter = {
    _id: { $in: await NeighborhoodMembership.find(base).distinct('user') },
    isActive: true
  };
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : '';
  if (search) userFilter.name = { $regex: escapeRegex(search), $options: 'i' };

  const filter = { ...base, user: { $in: await User.find(userFilter).distinct('_id') } };
  res.json(await paginate(NeighborhoodMembership, filter, req.query, {
    select: 'user membershipRole approvedAt',
    populate: { path: 'user', select: 'name profileImage' }
  }));
});

// A member decides whether to appear in this neighborhood's directory
export const setDirectoryPrivacy = handle(async (req, res) => {
  if (typeof req.body.showInDirectory !== 'boolean') {
    return fail(res, 400, 'showInDirectory must be true or false.');
  }
  const data = await NeighborhoodMembership.findOneAndUpdate(
    { user: req.user._id, neighborhood: req.neighborhood._id, status: 'approved' },
    { $set: { showInDirectory: req.body.showInDirectory } },
    { new: true }
  );
  if (!data) return fail(res, 404, 'Approved membership not found.');
  res.json({ success: true, data });
});