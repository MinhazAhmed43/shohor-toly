import { CommunityPost, PostComment, HelpRequest, LostFoundPost } from '../models/CommunityModels.js';
import {
  CommunityPoll, NeighborhoodNotice, CommunityContentReport, CONTENT_REPORT_STATUSES
} from '../models/CommunityEngagementModels.js';
import { NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable, isOwner } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';
import { notifyUser } from '../utils/communityNotify.js';

const TARGETS = {
  post: CommunityPost, comment: PostComment, help: HelpRequest,
  lost_found: LostFoundPost, poll: CommunityPoll, notice: NeighborhoodNotice
};

export const createReport = handle(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  // comments have no visibility of their own, so check the parent post instead
  const filter = targetType === 'comment'
    ? { neighborhood: req.neighborhood._id, moderationState: 'active' }
    : readable(req);
  const target = await TARGETS[targetType].findOne({ ...filter, _id: targetId });
  if (!target) return fail(res, 404, 'Content not found.');
  if (isOwner(req, target)) return fail(res, 400, 'You cannot report your own content.');
  try {
    await CommunityContentReport.create({
      reporter: req.user._id, neighborhood: req.neighborhood._id,
      targetType, targetId, targetAuthor: target.author, reason, details
    });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, 'You have already reported this.');
    throw err;
  }
  res.status(201).json({ success: true, message: 'Report received.' });
});

// A local admin never sees reports about their own content, which protects the reporter
const queueFilter = (req) => ({
  neighborhood: req.neighborhood._id,
  ...(req.user.role === 'admin' ? {} : { targetAuthor: { $ne: req.user._id } })
});

export const listReports = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can see reports.');
  const filter = queueFilter(req);
  if (CONTENT_REPORT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const result = await paginate(CommunityContentReport, filter, req.query, {
    populate: [{ path: 'reporter', select: 'name' }, { path: 'targetAuthor', select: 'name' }]
  });
  result.data = await Promise.all(result.data.map(async (r) => ({
    ...r,
    target: await TARGETS[r.targetType].findById(r.targetId)
      .select('content title description question body moderationState').lean()
  })));
  res.json(result);
});

export const reviewReport = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can review reports.');
  const report = isValidObjectId(req.params.reportId)
    ? await CommunityContentReport.findOne({ ...queueFilter(req), _id: req.params.reportId })
    : null;
  if (!report) return fail(res, 404, 'Report not found.');

  const { action, note = '' } = req.body;
  const Model = TARGETS[report.targetType];
  const target = await Model.findOne({ _id: report.targetId, neighborhood: req.neighborhood._id });

  if (action === 'hide' || action === 'restore') {
    // content deleted by its author stays deleted
    const from = action === 'hide' ? 'active' : 'hidden';
    if (!target || target.moderationState !== from) {
      return fail(res, 409, `This content cannot be ${action === 'hide' ? 'hidden' : 'restored'}.`);
    }
    target.set({ moderationState: action === 'hide' ? 'hidden' : 'active', moderatedBy: req.user._id });
    await target.save();
    if (report.targetType === 'comment') {
      const commentCount = await PostComment.countDocuments({ post: target.post, moderationState: 'active' });
      await CommunityPost.updateOne({ _id: target.post }, { commentCount }, { timestamps: false });
    }
  }

  if (action === 'restrict') {
    const membership = await NeighborhoodMembership.findOne({
      user: report.targetAuthor, neighborhood: req.neighborhood._id, status: 'approved'
    });
    if (!membership) return fail(res, 409, 'This user is not an active member.');
    if (membership.membershipRole === 'local_admin' && req.user.role !== 'admin') {
      return fail(res, 403, 'Only the main admin can restrict a local admin.');
    }
    membership.set({ status: 'suspended', reviewedBy: req.user._id, reviewedAt: new Date() });
    await membership.save();
  }

  report.status = { review: 'reviewing', dismiss: 'dismissed' }[action] || 'resolved';
  report.set({ reviewedBy: req.user._id, reviewNote: note, reviewedAt: new Date() });
  report.history.push({ action, by: req.user._id, note });
  await report.save();

  const messages = {
    hide: 'Your content was hidden by a moderator',
    restore: 'Your content has been restored',
    warn: `Warning from a moderator${note ? `: ${note}` : ''}`.slice(0, 160),
    restrict: 'Your community access has been suspended'
  };
  if (messages[action]) {
    await notifyUser(report.targetAuthor, 'neighborhood_moderation', messages[action], req.neighborhood);
  }
  res.json({ success: true, data: report });
});