import { Neighborhood, NeighborhoodMembership, MEMBERSHIP_STATUSES } from '../models/NeighborhoodModels.js';
import { CommunityPost, HelpRequest, LostFoundPost, HELP_STATUSES, LOST_FOUND_STATUSES } from '../models/CommunityModels.js';
import { NeighborhoodNotice, CommunityContentReport, CONTENT_REPORT_STATUSES } from '../models/CommunityEngagementModels.js';
import { Event } from '../models/CivicModels.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);

// Start of the current month in Bangladesh time (UTC+6)
const monthStart = () => {
  const local = new Date(Date.now() + DAY / 4);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - DAY / 4);
};

// Older records have no approvedAt, so reviewedAt is used for them
const joinedSince = (date) => ({
  status: 'approved',
  $or: [{ approvedAt: { $gte: date } }, { approvedAt: null, reviewedAt: { $gte: date } }]
});

const upcomingEvents = () => ({
  isPublished: true,
  status: { $ne: 'cancelled' },
  endDate: { $gte: new Date() }
});

async function byStatus(Model, match, statuses) {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: '$status', total: { $sum: 1 } } }]);
  const result = Object.fromEntries(statuses.map((s) => [s, 0]));
  rows.forEach((r) => { result[r._id] = r.total; });
  return result;
}

// ---------- Public statistics (numbers only, no personal data) ----------

export const publicStats = handle(async (req, res) => {
  const hood = { neighborhood: req.neighborhood._id };
  const active = { ...hood, moderationState: 'active' };
  const recent = { ...active, createdAt: { $gte: daysAgo(30) } };

  const [verifiedMembers, newMembers30Days, newMembersThisMonth, posts, events, resolvedHelp,
    recentPosts, recentHelp, recentLostFound] = await Promise.all([
    NeighborhoodMembership.countDocuments({ ...hood, status: 'approved' }),
    NeighborhoodMembership.countDocuments({ ...hood, ...joinedSince(daysAgo(30)) }),
    NeighborhoodMembership.countDocuments({ ...hood, ...joinedSince(monthStart()) }),
    CommunityPost.countDocuments(active),
    Event.countDocuments({ ...hood, ...upcomingEvents() }),
    HelpRequest.countDocuments({ ...active, status: 'resolved' }),
    CommunityPost.countDocuments(recent),
    HelpRequest.countDocuments(recent),
    LostFoundPost.countDocuments(recent)
  ]);

  res.json({
    success: true,
    data: {
      verifiedMembers, newMembers30Days, newMembersThisMonth, posts,
      upcomingEvents: events, resolvedHelp,
      activity30Days: { posts: recentPosts, helpRequests: recentHelp, lostFound: recentLostFound }
    }
  });
});

// ---------- Recent activity (reads existing data, stores nothing) ----------

export const activitySummary = handle(async (req, res) => {
  const filter = readable(req);
  const latest = (Model, fields, extra = {}) =>
    Model.find({ ...filter, ...extra }).sort({ createdAt: -1 }).limit(5).select(fields).lean();
  const notExpired = { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] };

  const [posts, helpRequests, lostFound, notices, events] = await Promise.all([
    latest(CommunityPost, 'content category createdAt'),
    latest(HelpRequest, 'title category status createdAt'),
    latest(LostFoundPost, 'title category status createdAt'),
    latest(NeighborhoodNotice, 'title type label isPinned createdAt',
      { ...notExpired, isApproved: { $ne: false } }),
    Event.find({
      neighborhood: req.neighborhood._id,
      ...upcomingEvents(),
      ...(req.access.isMember ? {} : { visibility: 'public' })
    }).sort({ startDate: 1 }).limit(5).select('title venue startDate').lean()
  ]);

  res.json({
    success: true,
    data: {
      posts: posts.map((p) => ({ ...p, content: p.content.slice(0, 140) })),
      helpRequests, lostFound, notices, events
    }
  });
});

// ---------- Admin statistics ----------

// What each current Local Admin did in the last 30 days (counts only)
async function localAdminActivity(match) {
  const rows = await NeighborhoodMembership.find({ ...match, status: 'approved', membershipRole: 'local_admin' })
    .limit(50)
    .populate('user', 'name')
    .populate('neighborhood', 'name')
    .lean();
  const since = { $gte: daysAgo(30) };

  return Promise.all(rows.filter((r) => r.user && r.neighborhood).map(async (r) => {
    const hood = { neighborhood: r.neighborhood._id };
    const by = r.user._id;
    const [reviews, notices, reports] = await Promise.all([
      NeighborhoodMembership.countDocuments({ ...hood, reviewedBy: by, reviewedAt: since }),
      NeighborhoodNotice.countDocuments({ ...hood, author: by, createdAt: since }),
      CommunityContentReport.countDocuments({ ...hood, reviewedBy: by, reviewedAt: since })
    ]);
    return { id: r._id, name: r.user.name, neighborhood: r.neighborhood.name, reviews, notices, reports };
  }));
}

// match = { neighborhood: id } for one neighborhood, {} for the whole platform
async function buildAdminStats(match) {
  const active = { ...match, moderationState: 'active' };
  const [memberships, localAdmins, growth, help, lostFound, reports, posts30Days,
    upcoming, reviews30Days] = await Promise.all([
    byStatus(NeighborhoodMembership, match, MEMBERSHIP_STATUSES),
    NeighborhoodMembership.countDocuments({ ...match, status: 'approved', membershipRole: 'local_admin' }),
    NeighborhoodMembership.aggregate([
      { $match: { ...match, status: 'approved' } },
      { $project: { joined: { $ifNull: ['$approvedAt', '$reviewedAt'] } } },
      { $match: { joined: { $gte: daysAgo(180) } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$joined', timezone: 'Asia/Dhaka' } },
        total: { $sum: 1 }
      } },
      { $sort: { _id: 1 } }
    ]),
    byStatus(HelpRequest, active, HELP_STATUSES),
    byStatus(LostFoundPost, active, LOST_FOUND_STATUSES),
    byStatus(CommunityContentReport, match, CONTENT_REPORT_STATUSES),
    CommunityPost.countDocuments({ ...active, createdAt: { $gte: daysAgo(30) } }),
    Event.countDocuments({ neighborhood: { $ne: null }, ...match, ...upcomingEvents() }),
    NeighborhoodMembership.countDocuments({ ...match, reviewedAt: { $gte: daysAgo(30) } })
  ]);

  return {
    memberships,
    activeLocalAdmins: localAdmins,
    growth: growth.map((g) => ({ month: g._id, total: g.total })),
    helpByStatus: help,
    lostFoundByStatus: lostFound,
    reportsByStatus: reports,
    posts30Days,
    upcomingEvents: upcoming,
    membershipReviews30Days: reviews30Days,
    adminActivity: await localAdminActivity(match)
  };
}

export const adminStats = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can see these statistics.');
  res.json({ success: true, data: await buildAdminStats({ neighborhood: req.neighborhood._id }) });
});

export const platformStats = handle(async (req, res) => {
  res.json({ success: true, data: await buildAdminStats({}) });
});

// ---------- Local Admin assignment history (Main Admin) ----------

export const adminHistory = handle(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id) || !(await Neighborhood.exists({ _id: id }))) {
    return fail(res, 404, 'Neighborhood not found.');
  }
  const filter = {
    $or: [{ neighborhood: id }, { fromNeighborhood: id }],
    action: { $in: ['assign_local', 'move_local', 'remove_local'] }
  };
  res.json(await paginate(AdminAuditLog, filter, req.query, {
    populate: [{ path: 'actor', select: 'name' }, { path: 'target', select: 'name' }]
  }));
});