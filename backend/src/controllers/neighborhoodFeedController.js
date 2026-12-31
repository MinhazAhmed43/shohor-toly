import { CommunityPost, PostComment, PostReaction, POST_CATEGORIES } from '../models/CommunityModels.js';
import { Notification } from '../models/NotificationModel.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable, isOwner } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const AUTHOR = { path: 'author', select: 'name profileImage' };
const pick = (source, keys) =>
  Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

const present = (req, doc, reacted) => ({
  ...doc,
  reacted,
  canEdit: req.access.isMember && isOwner(req, doc),
  canDelete: isOwner(req, doc) || req.access.isAdmin,
  canPin: req.access.isAdmin
});

const findPost = (req) =>
  isValidObjectId(req.params.postId)
    ? CommunityPost.findOne({ ...readable(req), _id: req.params.postId })
    : null;

async function notifyAuthor(req, post, type, title) {
  if (isOwner(req, post)) return;
  const key = { recipient: post.author, type, relatedPost: post._id, isRead: false };
  // one unread notice per post and type is enough
  if (await Notification.exists(key)) return;
  await Notification.create({
    ...key, title, message: `${title} (${req.neighborhood.name})`, relatedNeighborhood: req.neighborhood._id
  });
}

const syncCount = async (Model, filter, postId, field) => {
  const total = await Model.countDocuments(filter);
  await CommunityPost.updateOne({ _id: postId }, { [field]: total }, { timestamps: false });
  return total;
};

export const listPosts = handle(async (req, res) => {
  const { category, search, sort } = req.query;
  const filter = readable(req);
  if (POST_CATEGORIES.includes(category)) filter.category = category;
  if (typeof search === 'string' && search.trim()) {
    const safe = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.content = { $regex: safe, $options: 'i' };
  }
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const order = sort === 'relevant'
    ? { isPinned: -1, reactionCount: -1, commentCount: -1, createdAt: -1 }
    : { isPinned: -1, createdAt: -1 };

  const [posts, total] = await Promise.all([
    CommunityPost.find(filter).sort(order).skip((page - 1) * limit).limit(limit).populate(AUTHOR).lean(),
    CommunityPost.countDocuments(filter)
  ]);
  const mine = req.user
    ? await PostReaction.find({ user: req.user._id, post: { $in: posts.map((p) => p._id) } }).distinct('post')
    : [];
  const reacted = new Set(mine.map(String));
  res.json({
    success: true,
    data: posts.map((p) => present(req, p, reacted.has(String(p._id)))),
    access: req.access,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

export const getPost = handle(async (req, res) => {
  const post = await findPost(req)?.populate(AUTHOR).lean();
  if (!post) return fail(res, 404, 'Post not found.');
  const reacted = Boolean(req.user && (await PostReaction.exists({ post: post._id, user: req.user._id })));
  res.json({ success: true, data: present(req, post, reacted) });
});

const adminOnly = (req, category) => category === 'Public Announcement' && !req.access.isAdmin;

export const createPost = handle(async (req, res) => {
  const data = pick(req.body, ['content', 'category', 'visibility', 'images']);
  if (adminOnly(req, data.category)) return fail(res, 403, 'Only admins can post public announcements.');
  const post = await CommunityPost.create({ ...data, neighborhood: req.neighborhood._id, author: req.user._id });
  res.status(201).json({ success: true, data: post });
});

export const updatePost = handle(async (req, res) => {
  const post = await findPost(req);
  if (!post) return fail(res, 404, 'Post not found.');
  if (!isOwner(req, post)) return fail(res, 403, 'You can only edit your own post.');
  const data = pick(req.body, ['content', 'category', 'visibility', 'images']);
  if (adminOnly(req, data.category)) return fail(res, 403, 'Only admins can post public announcements.');
  await post.set(data).save();
  res.json({ success: true, data: post });
});

// Owner deletes, admin hides. Owner may delete even after leaving, so no member check here.
export const deletePost = handle(async (req, res) => {
  const post = isValidObjectId(req.params.postId)
    ? await CommunityPost.findOne({ _id: req.params.postId, neighborhood: req.neighborhood._id, moderationState: 'active' })
    : null;
  const own = post && isOwner(req, post);
  if (!post || (!own && !req.access.isAdmin)) return fail(res, 404, 'Post not found.');
  post.set({ moderationState: own ? 'deleted' : 'hidden', moderatedBy: own ? null : req.user._id, isPinned: false });
  await post.save();
  res.json({ success: true, message: 'Post removed.' });
});

export const pinPost = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can pin posts.');
  const post = await findPost(req);
  if (!post) return fail(res, 404, 'Post not found.');
  post.isPinned = req.body.isPinned;
  await post.save();
  res.json({ success: true, data: post });
});

export const toggleReaction = handle(async (req, res) => {
  const post = await findPost(req);
  if (!post) return fail(res, 404, 'Post not found.');
  const key = { post: post._id, user: req.user._id };
  const { deletedCount } = await PostReaction.deleteOne(key);
  if (!deletedCount) {
    try {
      await PostReaction.create({ ...key, neighborhood: req.neighborhood._id });
      await notifyAuthor(req, post, 'neighborhood_reaction', 'Someone liked your post');
    } catch (err) {
      if (err.code !== 11000) throw err; // double click: the reaction already exists
    }
  }
  const reactionCount = await syncCount(PostReaction, { post: post._id }, post._id, 'reactionCount');
  res.json({ success: true, data: { reacted: !deletedCount, reactionCount } });
});

export const listComments = handle(async (req, res) => {
  const post = await findPost(req);
  if (!post) return fail(res, 404, 'Post not found.');
  const result = await paginate(PostComment, { post: post._id, moderationState: 'active' }, req.query, { populate: AUTHOR });
  result.data = result.data.map((c) => ({
    ...c,
    canEdit: req.access.isMember && isOwner(req, c),
    canDelete: isOwner(req, c) || req.access.isAdmin
  }));
  res.json(result);
});

const activeComments = (postId) => ({ post: postId, moderationState: 'active' });

export const createComment = handle(async (req, res) => {
  const post = await findPost(req);
  if (!post) return fail(res, 404, 'Post not found.');
  const comment = await PostComment.create({
    content: req.body.content, post: post._id, neighborhood: req.neighborhood._id, author: req.user._id
  });
  await syncCount(PostComment, activeComments(post._id), post._id, 'commentCount');
  await notifyAuthor(req, post, 'neighborhood_comment', 'New comment on your post');
  res.status(201).json({ success: true, data: comment });
});

const findComment = async (req) => {
  const post = await findPost(req);
  if (!post || !isValidObjectId(req.params.commentId)) return null;
  return PostComment.findOne({ ...activeComments(post._id), _id: req.params.commentId });
};

export const updateComment = handle(async (req, res) => {
  const comment = await findComment(req);
  if (!comment) return fail(res, 404, 'Comment not found.');
  if (!isOwner(req, comment)) return fail(res, 403, 'You can only edit your own comment.');
  comment.content = req.body.content;
  await comment.save();
  res.json({ success: true, data: comment });
});

export const deleteComment = handle(async (req, res) => {
  const comment = await findComment(req);
  const own = comment && isOwner(req, comment);
  if (!comment || (!own && !req.access.isAdmin)) return fail(res, 404, 'Comment not found.');
  comment.set({ moderationState: own ? 'deleted' : 'hidden', moderatedBy: own ? null : req.user._id });
  await comment.save();
  await syncCount(PostComment, activeComments(comment.post), comment.post, 'commentCount');
  res.json({ success: true, message: 'Comment removed.' });
});