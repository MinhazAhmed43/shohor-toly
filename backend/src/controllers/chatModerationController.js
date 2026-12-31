import { ChatMessage, MessageReport, ChatModerationLog, MESSAGE_REPORT_STATUSES } from '../models/ChatModels.js';
import { Notification } from '../models/NotificationModel.js';
import { groupAccess } from '../services/chatAccess.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { present } from './chatController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const isMainAdmin = (req) => req.user.role === 'admin';

// Main admin: everything. Local admin: only group reports of their own neighborhood.
async function scopeOf(req) {
  const { neighborhoodId } = req.query;
  if (!neighborhoodId) return isMainAdmin(req) ? {} : null;
  const access = await groupAccess(req.user, neighborhoodId);
  return access?.canModerate ? { neighborhood: access.neighborhood._id } : null;
}

// Only the reported text is shown; a report never opens the rest of a private chat
export const listReports = handle(async (req, res) => {
  const filter = await scopeOf(req);
  if (!filter) return fail(res, 403, 'You cannot see these reports.');
  if (!isMainAdmin(req)) filter.targetUser = { $ne: req.user._id };
  if (MESSAGE_REPORT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  res.json(await paginate(MessageReport, filter, req.query, {
    populate: [
      { path: 'reporter', select: 'name' },
      { path: 'targetUser', select: 'name' },
      { path: 'neighborhood', select: 'name' }
    ]
  }));
});

export const listLog = handle(async (req, res) => {
  const filter = await scopeOf(req);
  if (!filter) return fail(res, 403, 'You cannot see this history.');
  res.json(await paginate(ChatModerationLog, filter, req.query, {
    populate: { path: 'moderator', select: 'name' }
  }));
});

export const reviewReport = handle(async (req, res) => {
  const report = isValidObjectId(req.params.reportId) ? await MessageReport.findById(req.params.reportId) : null;
  if (!report) return fail(res, 404, 'Report not found.');
  if (!isMainAdmin(req)) {
    const access = report.neighborhood && (await groupAccess(req.user, report.neighborhood));
    // a local admin never handles a report about their own message
    if (!access?.canModerate || String(report.targetUser) === String(req.user._id)) {
      return fail(res, 404, 'Report not found.');
    }
  }

  const { action, note = '' } = req.body;
  if (action === 'hide' || action === 'restore') {
    const message = await ChatMessage.findById(report.message);
    // a message deleted by its own sender stays deleted
    const byModerator = message?.deletedAt && String(message.deletedBy) !== String(message.sender);
    if (!message || (action === 'hide' ? message.deletedAt : !byModerator)) {
      return fail(res, 409, `This message cannot be ${action === 'hide' ? 'hidden' : 'restored'}.`);
    }
    message.set(action === 'hide'
      ? { deletedAt: new Date(), deletedBy: req.user._id }
      : { deletedAt: null, deletedBy: null });
    await message.save();
    await message.populate('sender', 'name profileImage');
    req.app.get('io')?.to(`conversation:${message.conversation}`).emit('message:updated', present(message.toObject()));
  }

  if (action === 'warn') {
    await Notification.create({
      recipient: report.targetUser,
      type: 'chat_moderation',
      title: 'Warning from a chat moderator',
      message: note || 'Please follow the community rules in chat.',
      relatedNeighborhood: report.neighborhood
    });
  }

  report.set({
    status: { review: 'reviewing', dismiss: 'dismissed' }[action] || 'resolved',
    reviewedBy: req.user._id,
    reviewedAt: new Date()
  });
  await report.save();
  await ChatModerationLog.create({
    moderator: req.user._id, action, note,
    message: report.message, report: report._id, neighborhood: report.neighborhood
  });
  res.json({ success: true, data: report });
});