import mongoose from 'mongoose';

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const optionalRef = (name) => ({ type: Schema.Types.ObjectId, ref: name, default: null });

export const CONVERSATION_TYPES = ['neighborhood_group', 'private'];
export const MESSAGE_MAX = 2000;
export const CHAT_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
export const MESSAGE_REPORT_REASONS = ['inappropriate', 'harassment', 'spam', 'scam', 'unsafe', 'other'];
export const MESSAGE_REPORT_STATUSES = ['pending', 'reviewing', 'resolved', 'dismissed'];

const conversationSchema = new Schema(
  {
    type: { type: String, enum: CONVERSATION_TYPES, required: true },
    neighborhood: optionalRef('Neighborhood'), // group chat only
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }], // private chat only
    pairKey: { type: String }, // "smallerId:biggerId", stops duplicate private chats
    createdBy: optionalRef('User'),
    lastMessage: optionalRef('ChatMessage'),
    lastMessageAt: { type: Date, default: null }
  },
  { timestamps: true }
);
conversationSchema.index(
  { neighborhood: 1 },
  { unique: true, partialFilterExpression: { type: 'neighborhood_group' } }
);
conversationSchema.index(
  { pairKey: 1 },
  { unique: true, partialFilterExpression: { pairKey: { $type: 'string' } } }
);
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

// Read position of each user; unread count = messages from others after lastReadAt
const memberSchema = new Schema(
  {
    conversation: ref('Conversation'),
    user: ref('User'),
    lastReadAt: { type: Date, default: () => new Date(0) }
  },
  { timestamps: true }
);
memberSchema.index({ conversation: 1, user: 1 }, { unique: true });

const messageSchema = new Schema(
  {
    conversation: ref('Conversation'),
    sender: ref('User'),
    text: { type: String, trim: true, maxlength: MESSAGE_MAX, default: '' },
    clientId: { type: String, maxlength: 64 }, // made by the browser, stops double send
    reactions: [{
      _id: false,
      user: ref('User'),
      emoji: { type: String, enum: CHAT_REACTIONS, required: true }
    }],
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    deletedBy: optionalRef('User')
  },
  { timestamps: true }
);
messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index(
  { sender: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } }
);

const reportSchema = new Schema(
  {
    message: ref('ChatMessage'),
    conversation: ref('Conversation'),
    neighborhood: optionalRef('Neighborhood'), // null = private message, main admin only
    reporter: ref('User'),
    targetUser: ref('User'),
    textSnapshot: { type: String, maxlength: MESSAGE_MAX }, // kept even if sender edits or deletes
    reason: { type: String, enum: MESSAGE_REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: MESSAGE_REPORT_STATUSES, default: 'pending' },
    reviewedBy: optionalRef('User'),
    reviewedAt: { type: Date, default: null }
  },
  { timestamps: true }
);
reportSchema.index({ reporter: 1, message: 1 }, { unique: true });
reportSchema.index({ neighborhood: 1, status: 1, createdAt: -1 });

const blockSchema = new Schema(
  { blocker: ref('User'), blocked: ref('User') },
  { timestamps: true }
);
blockSchema.index({ blocker: 1, blocked: 1 }, { unique: true });
blockSchema.index({ blocked: 1 });

// Audit record for every moderation action
const moderationLogSchema = new Schema(
  {
    moderator: ref('User'),
    action: { type: String, required: true, maxlength: 30 },
    message: optionalRef('ChatMessage'),
    report: optionalRef('MessageReport'),
    neighborhood: optionalRef('Neighborhood'),
    note: { type: String, trim: true, maxlength: 500, default: '' }
  },
  { timestamps: true }
);
moderationLogSchema.index({ neighborhood: 1, createdAt: -1 });

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const Conversation = model('Conversation', conversationSchema);
export const ConversationMember = model('ConversationMember', memberSchema);
export const ChatMessage = model('ChatMessage', messageSchema);
export const MessageReport = model('MessageReport', reportSchema);
export const UserBlock = model('UserBlock', blockSchema);
export const ChatModerationLog = model('ChatModerationLog', moderationLogSchema);