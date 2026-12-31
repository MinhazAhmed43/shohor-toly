import { Notification } from '../models/NotificationModel.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable, isOwner } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const AUTHOR = { path: 'author', select: 'name profileImage' };
const FIELDS = ['title', 'description', 'category', 'visibility', 'approximateLocation', 'image'];
const DONE = ['resolved', 'closed', 'cancelled'];
export const EMERGENCY_NOTICE =
  'This is community help, not an official emergency service. In a real emergency call 999.';

const pick = (source) =>
  Object.fromEntries(FIELDS.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

// One set of handlers, used for both Help Requests and Lost & Found
export default function listingController(Model, label, notice) {
  const present = (req, doc) => ({
    ...doc,
    canEdit: req.access.isMember && isOwner(req, doc),
    canDelete: isOwner(req, doc) || req.access.isAdmin
  });
  const find = (req, filter) =>
    isValidObjectId(req.params.itemId) ? Model.findOne({ ...filter, _id: req.params.itemId }) : null;

  return {
    list: handle(async (req, res) => {
      const { category, status, search } = req.query;
      const filter = readable(req);
      if (typeof category === 'string' && category) filter.category = category;
      if (typeof status === 'string' && status) filter.status = status;
      if (typeof search === 'string' && search.trim()) {
        const safe = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = ['title', 'description'].map((f) => ({ [f]: { $regex: safe, $options: 'i' } }));
      }
      const result = await paginate(Model, filter, req.query, { populate: AUTHOR });
      result.data = result.data.map((d) => present(req, d));
      res.json({ ...result, access: req.access, notice });
    }),

    get: handle(async (req, res) => {
      const item = await find(req, readable(req))?.populate(AUTHOR).lean();
      if (!item) return fail(res, 404, `${label} not found.`);
      res.json({ success: true, data: present(req, item), notice });
    }),

    create: handle(async (req, res) => {
      const item = await Model.create({
        ...pick(req.body), neighborhood: req.neighborhood._id, author: req.user._id
      });
      res.status(201).json({ success: true, data: item, notice });
    }),

    update: handle(async (req, res) => {
      const item = await find(req, readable(req));
      if (!item) return fail(res, 404, `${label} not found.`);
      const own = isOwner(req, item);
      if (!own && !req.access.isAdmin) return fail(res, 403, 'You can only update your own entry.');

      // an admin may change status, but never rewrite someone else's words
      if (own) item.set(pick(req.body));
      const { status } = req.body;
      const changed = status && status !== item.status;
      if (changed) item.set({ status, resolvedAt: DONE.includes(status) ? new Date() : null });
      await item.save();

      if (changed && !own) {
        const title = `${label} status changed to ${status}`;
        await Notification.create({
          recipient: item.author, type: 'neighborhood_status', title,
          message: `${title} (${req.neighborhood.name})`, relatedNeighborhood: req.neighborhood._id
        });
      }
      res.json({ success: true, data: item });
    }),

    remove: handle(async (req, res) => {
      const item = await find(req, { neighborhood: req.neighborhood._id, moderationState: 'active' });
      const own = item && isOwner(req, item);
      if (!item || (!own && !req.access.isAdmin)) return fail(res, 404, `${label} not found.`);
      item.set({ moderationState: own ? 'deleted' : 'hidden', moderatedBy: own ? null : req.user._id });
      await item.save();
      res.json({ success: true, message: `${label} removed.` });
    })
  };
}