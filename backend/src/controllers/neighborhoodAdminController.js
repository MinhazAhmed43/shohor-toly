import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { Neighborhood, NeighborhoodMembership, MEMBERSHIP_STATUSES } from '../models/NeighborhoodModels.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';
import { handle, fail, paginate, searchFilter, notify } from './neighborhoodController.js';

const FIELDS = ['name', 'description', 'city', 'ward', 'area', 'address', 'coverImage'];
const RESERVED = ['my', 'notifications'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, k === 'area' ? body[k] || null : body[k]]));
const slugify = (s) =>
  s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

export const listMemberships = handle(async (req, res) => {
  const filter = { neighborhood: req.neighborhood._id };
  if (MEMBERSHIP_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.role === 'local_admin') filter.membershipRole = 'local_admin';
  res.json(await paginate(NeighborhoodMembership, filter, req.query, {
    populate: { path: 'user', select: 'name email profileImage' }
  }));
});

const TRANSITIONS = {
  approve: ['pending', 'approved'],
  reject: ['pending', 'rejected'],
  suspend: ['approved', 'suspended'],
  restore: ['suspended', 'approved']
};

export const reviewMembership = handle(async (req, res) => {
  const { membershipId } = req.params;
  if (!isValidObjectId(membershipId)) return fail(res, 400, 'Invalid membership ID.');
  const membership = await NeighborhoodMembership.findOne({ _id: membershipId, neighborhood: req.neighborhood._id });
  if (!membership) return fail(res, 404, 'Membership not found.');
  if (membership.user.equals(req.user._id)) return fail(res, 403, 'You cannot review your own membership.');
  if (membership.membershipRole === 'local_admin' && req.user.role !== 'admin') {
    return fail(res, 403, 'Only the Main Admin can manage a Local Admin.');
  }

  const { action, rejectionReason = '' } = req.body;
  const [from, to] = TRANSITIONS[action];
  if (membership.status !== from) return fail(res, 409, `Cannot ${action} a ${membership.status} membership.`);

  // approve = new join date; restore keeps the old one (so it is not counted as a new member)
  if (action === 'approve') membership.approvedAt = new Date();
  if (action === 'restore' && !membership.approvedAt) membership.approvedAt = membership.requestedAt;

  membership.set({
    status: to, reviewedBy: req.user._id, reviewedAt: new Date(),
    rejectionReason: action === 'reject' ? rejectionReason : ''
  });
  await membership.save();
  if (action === 'approve' || action === 'reject') {
    await notify([membership.user], `neighborhood_${to}`, `Membership ${to}`, req.neighborhood);
  }
  res.json({ success: true, data: membership });
});

export const adminListNeighborhoods = handle(async (req, res) => {
  const filter = searchFilter(req.query);
  if (['active', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  res.json(await paginate(Neighborhood, filter, req.query, { select: '+address' }));
});

export const createNeighborhood = handle(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.name);
  if (!slug || RESERVED.includes(slug)) return fail(res, 400, 'Please choose a different name or slug.');
  if (await Neighborhood.exists({ slug })) return fail(res, 409, 'This slug already exists.');
  const data = await Neighborhood.create({ ...pick(req.body), slug, createdBy: req.user._id });
  res.status(201).json({ success: true, data });
});

async function updateById(req, res, changes) {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Invalid neighborhood ID.');
  const data = await Neighborhood.findByIdAndUpdate(req.params.id, { $set: changes }, { new: true, runValidators: true });
  if (!data) return fail(res, 404, 'Neighborhood not found.');
  res.json({ success: true, data });
}

export const updateNeighborhood = handle((req, res) => updateById(req, res, pick(req.body)));
export const setNeighborhoodStatus = handle((req, res) => updateById(req, res, { status: req.body.status }));

export const setLocalAdmin = handle(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Invalid neighborhood ID.');
  const neighborhood = await Neighborhood.findById(req.params.id);
  if (!neighborhood) return fail(res, 404, 'Neighborhood not found.');
  const assign = req.body.action === 'assign';
  const data = await NeighborhoodMembership.findOneAndUpdate(
    { neighborhood: neighborhood._id, user: req.body.userId, status: 'approved' },
    { $set: { membershipRole: assign ? 'local_admin' : 'resident' } },
    { new: true }
  );
  if (!data) return fail(res, 409, 'The user needs an approved membership first.');
  await AdminAuditLog.create({
    actor: req.user._id, target: data.user, action: assign ? 'assign_local' : 'remove_local',
    neighborhood: neighborhood._id, toRole: data.membershipRole
  });
  if (assign) await notify([data.user], 'neighborhood_admin', 'You are now a Local Admin', neighborhood);
  res.json({ success: true, data });
});