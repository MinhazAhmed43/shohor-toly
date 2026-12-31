import { Conversation, ChatMessage, MessageReport, UserBlock } from '../models/ChatModels.js';
import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { User } from '../models/CoreModels.js';
import { canSendPrivate, conversationAccess, pairKeyOf } from '../services/chatAccess.js';
import { handle, fail } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const PERSON = 'name profileImage'; // never send phone, email or address

// People you may start a chat with: same neighborhood, active, no block either way
export const searchUsers = handle(async (req, res) => {
  const me = req.user._id;
  const joined = await NeighborhoodMembership.find({ user: me, status: 'approved' }).distinct('neighborhood');
  const hoods = await Neighborhood.find({ _id: { $in: joined }, status: 'active' }).distinct('_id');
  const [neighbors, iBlocked, blockedMe] = await Promise.all([
    NeighborhoodMembership.find({ neighborhood: { $in: hoods }, status: 'approved', user: { $ne: me } })
      .distinct('user'),
    UserBlock.find({ blocker: me }).distinct('blocked'),
    UserBlock.find({ blocked: me }).distinct('blocker')
  ]);
  const hidden = new Set([...iBlocked, ...blockedMe].map(String));
  const filter = { _id: { $in: neighbors.filter((id) => !hidden.has(String(id))) }, isActive: true };
  const { search } = req.query;
  if (typeof search === 'string' && search.trim()) {
    const safe = search.trim().slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: safe, $options: 'i' };
  }
  const data = await User.find(filter).select(PERSON).sort({ name: 1 }).limit(20).lean();
  res.json({ success: true, data });
});

export const startPrivate = handle(async (req, res) => {
  const { userId } = req.body;
  // one message for every refusal, so nobody can find out who blocked them
  if (!(await canSendPrivate(req.user, userId))) return fail(res, 403, 'You cannot message this user.');

  const pairKey = pairKeyOf(req.user._id, userId);
  let conversation;
  try {
    conversation = await Conversation.findOneAndUpdate(
      { pairKey },
      { $setOnInsert: { type: 'private', participants: [req.user._id, userId], createdBy: req.user._id } },
      { upsert: true, new: true }
    );
  } catch (err) {
    if (err.code !== 11000) throw err; // both users started it at the same moment
    conversation = await Conversation.findOne({ pairKey });
  }
  const other = await User.findById(userId).select(PERSON).lean();
  res.json({ success: true, data: { _id: conversation._id, type: 'private', other } });
});

export const listBlocks = handle(async (req, res) => {
  const data = await UserBlock.find({ blocker: req.user._id })
    .sort({ createdAt: -1 }).populate('blocked', PERSON).lean();
  res.json({ success: true, data });
});

export const blockUser = handle(async (req, res) => {
  const { userId } = req.body;
  if (userId === String(req.user._id)) return fail(res, 400, 'You cannot block yourself.');
  if (!(await User.exists({ _id: userId }))) return fail(res, 404, 'User not found.');
  const key = { blocker: req.user._id, blocked: userId };
  await UserBlock.updateOne(key, { $setOnInsert: key }, { upsert: true });
  res.status(201).json({ success: true, message: 'User blocked.' });
});

export const unblockUser = handle(async (req, res) => {
  if (!isValidObjectId(req.params.userId)) return fail(res, 400, 'Invalid user ID.');
  await UserBlock.deleteOne({ blocker: req.user._id, blocked: req.params.userId });
  res.json({ success: true, message: 'User unblocked.' });
});

export const reportMessage = handle(async (req, res) => {
  const message = isValidObjectId(req.params.messageId)
    ? await ChatMessage.findOne({ _id: req.params.messageId, deletedAt: null })
    : null;
  const access = message && (await conversationAccess(req.user, message.conversation));
  if (!access) return fail(res, 404, 'Message not found.');
  if (String(message.sender) === String(req.user._id)) return fail(res, 400, 'You cannot report your own message.');

  const { reason, details } = req.body;
  try {
    await MessageReport.create({
      message: message._id,
      conversation: message.conversation,
      neighborhood: access.conversation.neighborhood, // null for private chats
      reporter: req.user._id,
      targetUser: message.sender,
      textSnapshot: message.text,
      reason,
      details
    });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, 'You have already reported this message.');
    throw err;
  }
  res.status(201).json({ success: true, message: 'Report received.' });
});