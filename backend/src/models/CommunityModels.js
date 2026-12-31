import mongoose from 'mongoose';

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

export const POST_CATEGORIES = [
  'General Discussion', 'Local News', 'Neighborhood Update', 'Public Announcement',
  'Community Help', 'Lost & Found', 'Event', 'Safety Alert', 'Other'
];
export const VISIBILITIES = ['public', 'members_only'];
export const CONTENT_STATUSES = ['active', 'hidden', 'deleted'];
export const HELP_CATEGORIES = [
  'Emergency Help', 'Blood Request', 'Borrow & Lend',
  'Service Needed', 'Volunteer Support', 'General Assistance'
];
export const HELP_STATUSES = ['open', 'in_progress', 'resolved', 'cancelled'];
export const LOST_FOUND_CATEGORIES = ['Lost Item', 'Found Item', 'Lost Pet', 'Found Pet', 'Other'];
export const LOST_FOUND_STATUSES = ['open', 'claimed', 'resolved', 'closed'];

const moderation = {
  moderationState: { type: String, enum: CONTENT_STATUSES, default: 'active' },
  moderatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
};

const postSchema = new Schema(
  {
    neighborhood: ref('Neighborhood'),
    author: ref('User'),
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: String, enum: POST_CATEGORIES, default: 'General Discussion' },
    visibility: { type: String, enum: VISIBILITIES, default: 'members_only' },
    images: [{ type: String }],
    isPinned: { type: Boolean, default: false },
    commentCount: { type: Number, default: 0 },
    reactionCount: { type: Number, default: 0 },
    ...moderation
  },
  { timestamps: true }
);
postSchema.index({ neighborhood: 1, moderationState: 1, isPinned: -1, createdAt: -1 });
postSchema.index({ neighborhood: 1, category: 1, createdAt: -1 });

const commentSchema = new Schema(
  {
    neighborhood: ref('Neighborhood'),
    post: ref('CommunityPost'),
    author: ref('User'),
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    ...moderation
  },
  { timestamps: true }
);
commentSchema.index({ post: 1, moderationState: 1, createdAt: 1 });

const reactionSchema = new Schema(
  { neighborhood: ref('Neighborhood'), post: ref('CommunityPost'), user: ref('User') },
  { timestamps: true }
);
reactionSchema.index({ post: 1, user: 1 }, { unique: true });

// Help requests and Lost & Found share one shape; only categories and statuses differ.
const listingSchema = (categories, statuses) => {
  const schema = new Schema(
    {
      neighborhood: ref('Neighborhood'),
      author: ref('User'),
      title: { type: String, required: true, trim: true, maxlength: 150 },
      description: { type: String, required: true, trim: true, maxlength: 2000 },
      category: { type: String, enum: categories, required: true },
      visibility: { type: String, enum: VISIBILITIES, default: 'members_only' },
      approximateLocation: { type: String, trim: true, maxlength: 150, default: '' },
      image: { type: String, default: '' },
      status: { type: String, enum: statuses, default: 'open' },
      resolvedAt: { type: Date, default: null },
      ...moderation
    },
    { timestamps: true }
  );
  schema.index({ neighborhood: 1, moderationState: 1, createdAt: -1 });
  schema.index({ neighborhood: 1, category: 1, status: 1 });
  return schema;
};

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const CommunityPost = model('CommunityPost', postSchema);
export const PostComment = model('PostComment', commentSchema);
export const PostReaction = model('PostReaction', reactionSchema);
export const HelpRequest = model('HelpRequest', listingSchema(HELP_CATEGORIES, HELP_STATUSES));
export const LostFoundPost = model('LostFoundPost', listingSchema(LOST_FOUND_CATEGORIES, LOST_FOUND_STATUSES));