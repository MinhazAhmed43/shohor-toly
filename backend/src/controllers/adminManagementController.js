import { User } from '../models/CoreModels.js';
import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { handle, fail, paginate, notify } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const activeUser = (id) => (isValidObjectId(id) ? User.findOne({ _id: id, isActive: true }) : null);

export const searchUsers = handle(async (req, res) => {
  const q = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  if (q.length < 2) return res.json({ success: true, data: [] });
  const regex = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const data = await User.find({ isActive: true, $or: [{ name: regex }, { email: regex }] })
    .select('name email role').limit(10).lean();
  res.json({ success: true, data });
});

export const listAdmins = handle(async (req, res) => {
  const [mainAdmins, localAdmins] = await Promise.all([
    User.find({ role: 'admin', isActive: true }).select('name email').sort({ name: 1 }).lean(),
    NeighborhoodMembership.find({ membershipRole: 'local_admin', status: 'approved' })
      .populate('user', 'name email').populate('neighborhood', 'name').lean()
  ]);
  res.json({ success: true, data: { mainAdmins, localAdmins: localAdmins.filter((m) => m.user && m.neighborhood) } });
});

export const addMainAdmin = handle(async (req, res) => {
  const user = await activeUser(req.body.userId);
  if (!user) return fail(res, 404, 'User not found.');
  if (user.role === 'admin') return fail(res, 409, 'This user is already a Main Admin.');
  const fromRole = user.role;
  await User.updateOne({ _id: user._id }, { role: 'admin' });
  await AdminAuditLog.create({ actor: req.user._id, target: user._id, action: 'promote_main', fromRole, toRole: 'admin' });
  res.json({ success: true, message: 'Main Admin added.' });
});

export const removeMainAdmin = handle(async (req, res) => {
  const { userId } = req.params;
  if (String(userId) === String(req.user._id)) {
    return fail(res, 400, 'You cannot remove your own admin role. Ask another Main Admin.');
  }
  const user = await activeUser(userId);
  if (!user || user.role !== 'admin') return fail(res, 404, 'Main Admin not found.');

  // give back the role they had before (a merchant stays a merchant)
  const last = await AdminAuditLog.findOne({ target: user._id, action: 'promote_main' }).sort({ createdAt: -1 });
  const toRole = last?.fromRole || 'user';
  await User.updateOne({ _id: user._id }, { role: toRole });
  // checked after the change, so two admins removing each other cannot leave none
  if (!(await User.exists({ role: 'admin', isActive: true }))) {
    await User.updateOne({ _id: user._id }, { role: 'admin' });
    return fail(res, 409, 'The last Main Admin cannot be removed.');
  }
  await AdminAuditLog.create({ actor: req.user._id, target: user._id, action: 'remove_main', fromRole: 'admin', toRole });
  res.json({ success: true, message: 'Main Admin removed.' });
});

// Assigns a Local Admin, or moves one when fromNeighborhoodId is given
export const assignLocalAdmin = handle(async (req, res) => {
  const { userId, neighborhoodId, fromNeighborhoodId } = req.body;
  const user = await activeUser(userId);
  if (!user) return fail(res, 404, 'User not found.');
  if (user.role === 'admin') return fail(res, 409, 'A Main Admin already manages every neighborhood.');
  const hood = isValidObjectId(neighborhoodId) ? await Neighborhood.findById(neighborhoodId) : null;
  if (!hood) return fail(res, 404, 'Neighborhood not found.');

  let from = null;
  if (fromNeighborhoodId) {
    if (String(fromNeighborhoodId) === String(hood._id)) return fail(res, 400, 'Choose a different neighborhood.');
    from = isValidObjectId(fromNeighborhoodId)
      ? await NeighborhoodMembership.findOne({ user: user._id, neighborhood: fromNeighborhoodId, membershipRole: 'local_admin' })
      : null;
    if (!from) return fail(res, 404, 'Current assignment not found.');
  }

  const current = await NeighborhoodMembership.findOne({ user: user._id, neighborhood: hood._id });
  if (current?.status === 'suspended') return fail(res, 409, 'This member is suspended there. Restore the membership first.');
  if (current?.status === 'approved' && current.membershipRole === 'local_admin') {
    return fail(res, 409, 'Already a Local Admin of this neighborhood.');
  }
  const membership = current || new NeighborhoodMembership({ user: user._id, neighborhood: hood._id });
  membership.set({ status: 'approved', membershipRole: 'local_admin', reviewedBy: req.user._id, reviewedAt: new Date() });
  await membership.save();
  if (from) await from.set({ membershipRole: 'resident' }).save();

  await AdminAuditLog.create({
    actor: req.user._id, target: user._id, action: from ? 'move_local' : 'assign_local',
    neighborhood: hood._id, fromNeighborhood: from?.neighborhood, fromRole: from ? 'local_admin' : 'resident', toRole: 'local_admin'
  });
  await notify([user._id], 'neighborhood_admin', 'You are now a Local Admin', hood);
  res.json({ success: true, message: 'Local Admin saved.' });
});

export const removeLocalAdmin = handle(async (req, res) => {
  const membership = isValidObjectId(req.params.membershipId)
    ? await NeighborhoodMembership.findOne({ _id: req.params.membershipId, membershipRole: 'local_admin' })
    : null;
  if (!membership) return fail(res, 404, 'Local Admin not found.');
  await membership.set({ membershipRole: 'resident' }).save();
  await AdminAuditLog.create({
    actor: req.user._id, target: membership.user, action: 'remove_local',
    neighborhood: membership.neighborhood, fromRole: 'local_admin', toRole: 'resident'
  });
  res.json({ success: true, message: 'Local Admin removed. The user stays a resident.' });
});

export const listAudit = handle(async (req, res) => {
  res.json(await paginate(AdminAuditLog, {}, req.query, {
    populate: [
      { path: 'actor', select: 'name' }, { path: 'target', select: 'name' },
      { path: 'neighborhood', select: 'name' }, { path: 'fromNeighborhood', select: 'name' }
    ]
  }));
});