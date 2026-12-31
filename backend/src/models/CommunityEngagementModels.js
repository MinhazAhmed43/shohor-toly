import mongoose from 'mongoose';
import { VISIBILITIES, CONTENT_STATUSES } from './CommunityModels.js';

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const userRef = { type: Schema.Types.ObjectId, ref: 'User', default: null };

export const NOTICE_TYPES = ['general', 'utility', 'road_drainage', 'meeting', 'safety', 'important',
  'water', 'electricity', 'road_traffic', 'maintenance', 'emergency', 'other'];
export const NOTICE_LABELS = ['officially_verified', 'admin_announcement', 'unverified', 'resident_submission'];
export const REPORT_TARGETS = ['post', 'comment', 'help', 'lost_found', 'poll', 'notice'];
export const REPORT_REASONS = ['inappropriate', 'harassment', 'spam', 'scam', 'fake_information', 'unsafe', 'other'];
export const CONTENT_REPORT_STATUSES = ['pending', 'reviewing', 'resolved', 'dismissed'];
export const MODERATION_ACTIONS = ['review', 'hide', 'restore', 'warn', 'restrict', 'dismiss'];

const visibility = { type: String, enum: VISIBILITIES, default: 'members_only' };
const moderation = {
  moderationState: { type: String, enum: CONTENT_STATUSES, default: 'active' },
  moderatedBy: userRef
};

const pollSchema = new Schema(
  {
    neighborhood: ref('Neighborhood'),
    author: ref('User'),
    question: { type: String, required: true, trim: true, maxlength: 300 },
    options: [{ text: { type: String, required: true, trim: true, maxlength: 120 } }],
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, required: true },
    closedAt: { type: Date, default: null },
    visibility,
    ...moderation
  },
  { timestamps: true }
);
pollSchema.index({ neighborhood: 1, moderationState: 1, createdAt: -1 });

const voteSchema = new Schema(
  { poll: ref('CommunityPoll'), user: ref('User'), option: { type: Schema.Types.ObjectId, required: true } },
  { timestamps: true }
);
voteSchema.index({ poll: 1, user: 1 }, { unique: true });

const noticeSchema = new Schema(
  {
    neighborhood: ref('Neighborhood'),
    author: ref('User'),
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 3000 },
    type: { type: String, enum: NOTICE_TYPES, default: 'general' },
    label: { type: String, enum: NOTICE_LABELS, default: 'admin_announcement' },
    visibility,
    isPinned: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    ...moderation
  },
  { timestamps: true }
);
noticeSchema.index({ neighborhood: 1, moderationState: 1, isPinned: -1, createdAt: -1 });

const contentReportSchema = new Schema(
  {
    reporter: ref('User'),
    neighborhood: ref('Neighborhood'),
    targetType: { type: String, enum: REPORT_TARGETS, required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    targetAuthor: ref('User'),
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: CONTENT_REPORT_STATUSES, default: 'pending' },
    reviewedBy: userRef,
    reviewNote: { type: String, trim: true, maxlength: 500, default: '' },
    reviewedAt: { type: Date, default: null },
    history: [{ action: String, by: userRef, note: String, at: { type: Date, default: Date.now } }]
  },
  { timestamps: true }
);
// one report per user per item
contentReportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });
contentReportSchema.index({ neighborhood: 1, status: 1, createdAt: -1 });

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const CommunityPoll = model('CommunityPoll', pollSchema);
export const PollVote = model('PollVote', voteSchema);
export const NeighborhoodNotice = model('NeighborhoodNotice', noticeSchema);
export const CommunityContentReport = model('CommunityContentReport', contentReportSchema);