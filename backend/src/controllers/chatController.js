import { Conversation, ConversationMember, ChatMessage, ChatModerationLog } from '../models/ChatModels.js';
import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { Notification } from '../models/NotificationModel.js';
import { groupAccess, conversationAccess } from '../services/chatAccess.js';
import { handle, fail } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const PERSON = 'name profileImage'; // never send phone, email or address
const SENDER = { path: 'sender', select: PERSON };

// Deleted text never leaves the server
export const present = (m) => ({
  _id: m._id,
  conversation: m.conversation,
  sender: m.sender,
  clientId: m.clientId,
  text: m.deletedAt ? '' : m.text,
  deleted: Boolean(m.deletedAt),
  editedAt: m.editedAt,
  reactions: m.deletedAt ? [] : m.reactions,
  createdAt: m.createdAt
});

// Does nothing until Socket.IO is added in batch 4
const emit = (req, conversationId, event, data) =>
  req.app.get('io')?.to(`conversation:${conversationId}`).emit(event, data);

const ensureGroup = (neighborhoodId) =>
  Conversation.findOneAndUpdate(
    { type: 'neighborhood_group', neighborhood: neighborhoodId },
    { $setOnInsert: { type: 'neighborhood_group', neighborhood: neighborhoodId } },
    { upsert: true, new: true }
  ).catch((err) => {
    if (err.code !== 11000) throw err; // two people opened it at the same moment
    return Conversation.findOne({ type: 'neighborhood_group', neighborhood: neighborhoodId });
  });

export const openGroup = handle(async (req, res) => {
  const access = await groupAccess(req.user, req.params.neighborhoodId);
  if (!access) return fail(res, 403, 'Only approved members can open this group chat.');
  const conversation = await ensureGroup(access.neighborhood._id);
  const { _id, name, slug } = access.neighborhood;
  res.json({
    success: true,
    data: { _id: conversation._id, type: conversation.type, neighborhood: { _id, name, slug } }
  });
});

export const listConversations = handle(async (req, res) => {
  const me = req.user._id;
  const joined = await NeighborhoodMembership.find({ user: me, status: 'approved' }).distinct('neighborhood');
  const hoods = await Neighborhood.find({ _id: { $in: joined }, status: 'active' }).distinct('_id');
  await Promise.all(hoods.map(ensureGroup));

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 20;
  const filter = {
    $or: [{ type: 'neighborhood_group', neighborhood: { $in: hoods } }, { type: 'private', participants: me }]
  };
  const [rows, total] = await Promise.all([
    Conversation.find(filter).sort({ lastMessageAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit)
      .populate('neighborhood', 'name slug')
      .populate('participants', PERSON)
      .populate('lastMessage', 'text sender deletedAt createdAt')
      .lean(),
    Conversation.countDocuments(filter)
  ]);
  const reads = await ConversationMember.find({ user: me, conversation: { $in: rows.map((c) => c._id) } }).lean();
  const readAt = new Map(reads.map((r) => [String(r.conversation), r.lastReadAt]));

  const data = await Promise.all(rows.map(async (c) => {
    const unread = await ChatMessage.countDocuments({
      conversation: c._id,
      sender: { $ne: me },
      deletedAt: null,
      createdAt: { $gt: readAt.get(String(c._id)) || new Date(0) }
    }, { limit: 100 });
    const last = c.lastMessage;
    return {
      _id: c._id,
      type: c.type,
      neighborhood: c.neighborhood,
      other: c.type === 'private' ? c.participants.find((p) => String(p._id) !== String(me)) : null,
      lastMessage: last && {
        text: last.deletedAt ? 'Message deleted' : last.text.slice(0, 80),
        sender: last.sender,
        createdAt: last.createdAt
      },
      unread
    };
  }));
  res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

// Newest 30, or the 30 before ?before=<messageId>; returned oldest first
export const listMessages = handle(async (req, res) => {
  const access = await conversationAccess(req.user, req.params.conversationId);
  if (!access) return fail(res, 404, 'Conversation not found.');
  const filter = { conversation: access.conversation._id };
  const { before } = req.query;
  if (isValidObjectId(before)) filter._id = { $lt: before };
  const rows = await ChatMessage.find(filter).sort({ _id: -1 }).limit(31).populate(SENDER).lean();
  const hasMore = rows.length > 30;
  res.json({
    success: true,
    data: rows.slice(0, 30).reverse().map(present),
    hasMore,
    canSend: access.canSend,
    canModerate: access.canModerate
  });
});

export const sendMessage = handle(async (req, res) => {
  const access = await conversationAccess(req.user, req.params.conversationId);
  if (!access) return fail(res, 404, 'Conversation not found.');
  if (!access.canSend) return fail(res, 403, 'You cannot send messages in this conversation.');

  const { text, clientId } = req.body;
  let message;
  try {
    message = await ChatMessage.create({
      conversation: access.conversation._id, sender: req.user._id, text, clientId
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
    // same clientId again: return the first copy instead of saving twice
    const old = await ChatMessage.findOne({ sender: req.user._id, clientId }).populate(SENDER).lean();
    return res.json({ success: true, data: present(old) });
  }
  await Conversation.updateOne(
    { _id: access.conversation._id },
    { lastMessage: message._id, lastMessageAt: message.createdAt }
  );
  await message.populate(SENDER);
  const data = present(message.toObject());
  emit(req, access.conversation._id, 'message:new', data);
  res.status(201).json({ success: true, data });
});

export const markRead = handle(async (req, res) => {
  const access = await conversationAccess(req.user, req.params.conversationId);
  if (!access) return fail(res, 404, 'Conversation not found.');
  await ConversationMember.updateOne(
    { conversation: access.conversation._id, user: req.user._id },
    { lastReadAt: new Date() },
    { upsert: true }
  );
  await Notification.updateMany(
    { recipient: req.user._id, relatedConversation: access.conversation._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.json({ success: true });
});

// The message plus the caller's rights in its conversation
async function findMessage(req) {
  if (!isValidObjectId(req.params.messageId)) return {};
  const message = await ChatMessage.findOne({ _id: req.params.messageId, deletedAt: null });
  if (!message) return {};
  const access = await conversationAccess(req.user, message.conversation);
  return access ? { message, access } : {};
}

async function saveAndSend(req, res, message) {
  await message.save();
  await message.populate(SENDER);
  const data = present(message.toObject());
  emit(req, data.conversation, 'message:updated', data);
  res.json({ success: true, data });
}

const isMine = (req, message) => String(message.sender) === String(req.user._id);

export const editMessage = handle(async (req, res) => {
  const { message, access } = await findMessage(req);
  if (!message) return fail(res, 404, 'Message not found.');
  if (!isMine(req, message) || !access.canSend) return fail(res, 403, 'You cannot edit this message.');
  message.set({ text: req.body.text, editedAt: new Date() });
  await saveAndSend(req, res, message);
});

export const deleteMessage = handle(async (req, res) => {
  const { message, access } = await findMessage(req);
  if (!message) return fail(res, 404, 'Message not found.');
  const own = isMine(req, message);
  if (!own && !access.canModerate) return fail(res, 403, 'You cannot delete this message.');
  message.set({ deletedAt: new Date(), deletedBy: req.user._id });
  if (!own) {
    await ChatModerationLog.create({
      moderator: req.user._id, action: 'delete',
      message: message._id, neighborhood: access.conversation.neighborhood
    });
  }
  await saveAndSend(req, res, message);
});

// Same emoji again removes it; a different emoji replaces the old one
export const reactToMessage = handle(async (req, res) => {
  const { message, access } = await findMessage(req);
  if (!message) return fail(res, 404, 'Message not found.');
  if (!access.canSend) return fail(res, 403, 'You cannot react here.');
  const { emoji } = req.body;
  const same = message.reactions.some((r) => String(r.user) === String(req.user._id) && r.emoji === emoji);
  message.reactions = message.reactions.filter((r) => String(r.user) !== String(req.user._id));
  if (!same) message.reactions.push({ user: req.user._id, emoji });
  await saveAndSend(req, res, message);
});