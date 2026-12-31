import { NeighborhoodNotice } from '../models/CommunityEngagementModels.js';
import { Event } from '../models/CivicModels.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';
import { notifyMembers } from '../utils/communityNotify.js';

const AUTHOR = { path: 'author', select: 'name' };
const pick = (source, keys) =>
  Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));
const NOTICE_FIELDS = ['title', 'body', 'type', 'label', 'visibility', 'isPinned', 'expiresAt'];
const SUGGEST_FIELDS = ['title', 'body', 'type', 'visibility', 'expiresAt'];
const EVENT_FIELDS = [
  'title', 'description', 'category', 'venue', 'startDate', 'endDate', 'images', 'visibility'
];

// ---------- Notices (admins publish) ----------

const isExpired = (n) => Boolean(n.expiresAt && new Date(n.expiresAt) <= new Date());
// only the main admin may mark something as officially verified
const badLabel = (req) => req.body.label === 'officially_verified' && req.user.role !== 'admin';

export const listNotices = handle(async (req, res) => {
  const filter = readable(req);
  const notExpired = [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }];
  if (req.query.expired === 'true') filter.expiresAt = { $lte: new Date() };
  else filter.$or = notExpired;
  // suggestions waiting for approval: only admins and the writer can see them
  if (!req.access.isAdmin) {
    filter.$and = [{ $or: [{ isApproved: { $ne: false } }, ...(req.user ? [{ author: req.user._id }] : [])] }];
  }
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 20;
  const [data, total] = await Promise.all([
    NeighborhoodNotice.find(filter).sort({ isPinned: -1, createdAt: -1 })
      .skip((page - 1) * limit).limit(limit).populate(AUTHOR).lean(),
    NeighborhoodNotice.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: data.map((n) => ({ ...n, isExpired: isExpired(n) })),
    access: req.access,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

const announceNotice = async (req, notice) => {
  if (notice.isPinned || ['important', 'emergency'].includes(notice.type)) {
    await notifyMembers(req.neighborhood, req.user._id, 'neighborhood_notice', `Important notice: ${notice.title}`);
  }
};

// Admin: published at once. Verified resident: a suggestion that waits for approval
export const createNotice = handle(async (req, res) => {
  const { isAdmin } = req.access;
  if (isAdmin && badLabel(req)) return fail(res, 403, 'Only the main admin can use this label.');
  const notice = await NeighborhoodNotice.create({
    ...pick(req.body, isAdmin ? NOTICE_FIELDS : SUGGEST_FIELDS),
    ...(isAdmin ? {} : { label: 'resident_submission', isApproved: false }),
    neighborhood: req.neighborhood._id,
    author: req.user._id
  });
  if (isAdmin) await announceNotice(req, notice);
  res.status(201).json({ success: true, data: notice });
});

const findNotice = (req) =>
  isValidObjectId(req.params.noticeId)
    ? NeighborhoodNotice.findOne({ ...readable(req), _id: req.params.noticeId })
    : null;

export const updateNotice = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can edit notices.');
  if (badLabel(req)) return fail(res, 403, 'Only the main admin can use this label.');
  const notice = await findNotice(req);
  if (!notice) return fail(res, 404, 'Notice not found.');
  const wasPending = notice.isApproved === false;
  await notice.set(pick(req.body, [...NOTICE_FIELDS, 'isApproved'])).save();
  if (wasPending && notice.isApproved) await announceNotice(req, notice);
  res.json({ success: true, data: notice });
});

export const deleteNotice = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can remove notices.');
  const notice = await findNotice(req);
  if (!notice) return fail(res, 404, 'Notice not found.');
  notice.set({ moderationState: 'hidden', moderatedBy: req.user._id });
  await notice.save();
  res.json({ success: true, message: 'Notice removed.' });
});

// ---------- Events (reuses the existing Event model) ----------

// Admins see drafts too; a resident also sees their own suggestions
function eventFilter(req) {
  const filter = { neighborhood: req.neighborhood._id };
  if (!req.access.isMember) filter.visibility = 'public';
  if (!req.access.isAdmin) {
    filter.$or = [{ isPublished: true }, ...(req.user ? [{ createdBy: req.user._id }] : [])];
  }
  return filter;
}

const findEvent = (req) =>
  isValidObjectId(req.params.eventId)
    ? Event.findOne({ ...eventFilter(req), _id: req.params.eventId })
    : null;

export const listEvents = handle(async (req, res) => {
  const result = await paginate(Event, eventFilter(req), req.query);
  res.json({ ...result, access: req.access });
});

export const getEvent = handle(async (req, res) => {
  const event = await findEvent(req)?.lean();
  if (!event) return fail(res, 404, 'Event not found.');
  res.json({ success: true, data: event });
});

const announce = (req, event) =>
  notifyMembers(req.neighborhood, req.user._id, 'neighborhood_event', `New event: ${event.title}`);

// Admin: may publish. Resident: saved as a suggestion until an admin publishes it
export const createEvent = handle(async (req, res) => {
  const { isAdmin } = req.access;
  const event = await Event.create({
    ...pick(req.body, EVENT_FIELDS),
    neighborhood: req.neighborhood._id,
    createdBy: req.user._id,
    isPublished: isAdmin && req.body.isPublished === true,
    source: isAdmin ? 'Admin Announcement' : 'Resident Submitted'
  });
  if (event.isPublished) await announce(req, event);
  res.status(201).json({ success: true, data: event });
});

export const updateEvent = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can edit events.');
  const event = await findEvent(req);
  if (!event) return fail(res, 404, 'Event not found.');
  const wasPublished = event.isPublished;
  await event.set(pick(req.body, [...EVENT_FIELDS, 'status', 'isPublished'])).save();
  if (!wasPublished && event.isPublished) await announce(req, event);
  res.json({ success: true, data: event });
});

export const deleteEvent = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can delete events.');
  const event = await findEvent(req);
  if (!event) return fail(res, 404, 'Event not found.');
  await event.deleteOne();
  res.json({ success: true, message: 'Event deleted.' });
});