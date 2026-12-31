// FILE: backend/src/controllers/civicPublicController.js (NEW)
import { Event, EmergencyContact, CityInformation } from '../models/index.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function publicResource({ Model, base, searchFields, sort, extraFilter, present = (x) => x }) {
  return {
    async list(req, res, next) {
      try {
        const { category, search } = req.query;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
        const filter = { ...base, ...(extraFilter ? extraFilter(req.query) : {}) };
        if (typeof category === 'string' && category.toLowerCase() !== 'all') filter.category = category;
        if (typeof search === 'string' && search.trim()) {
          const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
          filter.$or = searchFields.map((field) => ({ [field]: regex }));
        }
        const [items, total] = await Promise.all([
          Model.find(filter).sort(typeof sort === 'function' ? sort(req.query) : sort)
            .skip((page - 1) * limit).limit(limit).lean(),
          Model.countDocuments(filter)
        ]);
        res.json({
          success: true,
          data: items.map(present),
          pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
      } catch (err) {
        next(err);
      }
    },
    async getOne(req, res, next) {
      try {
        const item = isValidObjectId(req.params.id)
          ? await Model.findOne({ ...base, _id: req.params.id }).lean()
          : null;
        if (!item) return res.status(404).json({ success: false, message: 'Record not found.' });
        res.json({ success: true, data: present(item) });
      } catch (err) {
        next(err);
      }
    }
  };
}

function withDisplayStatus(event) {
  const now = new Date();
  let displayStatus = 'ongoing';
  if (event.status === 'cancelled') displayStatus = 'cancelled';
  else if (event.startDate > now) displayStatus = 'upcoming';
  else if (event.endDate < now) displayStatus = 'past';
  return { ...event, displayStatus };
}

export const publicEvents = publicResource({
  Model: Event,
  base: { isPublished: true, visibility: { $ne: 'members_only' } },
  searchFields: ['title'],
  present: withDisplayStatus,
  sort: ({ when }) => ({ startDate: when === 'past' ? -1 : 1 }),
  extraFilter: ({ when }) => {
    const now = new Date();
    if (when === 'upcoming') return { startDate: { $gt: now } };
    if (when === 'ongoing') return { startDate: { $lte: now }, endDate: { $gte: now } };
    if (when === 'past') return { endDate: { $lt: now } };
    return {};
  }
});

export const publicEmergency = publicResource({
  Model: EmergencyContact,
  base: { isActive: { $ne: false }, verificationStatus: { $ne: 'demo_placeholder' } },
  searchFields: ['name', 'area'],
  sort: { verificationStatus: -1, name: 1 }
});

export const publicCity = publicResource({
  Model: CityInformation,
  base: { isPublished: true },
  searchFields: ['title'],
  sort: { title: 1 }
});