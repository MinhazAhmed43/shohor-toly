import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/securityMiddleware.js';
import { canRead, requireMember, loadAccess } from '../middleware/communityAccess.js';
import * as rules from '../validators/communityValidators.js';
import * as feed from '../controllers/neighborhoodFeedController.js';
import listingController, { EMERGENCY_NOTICE } from '../controllers/neighborhoodListingController.js';
import { HelpRequest, LostFoundPost } from '../models/CommunityModels.js';

const router = Router();
const base = '/neighborhoods/:neighborhoodId';
const signedIn = [authenticateUser, loadAccess]; // handler checks owner or admin

// ---------- Feed ----------
router.get(`${base}/posts`, ...canRead, feed.listPosts);
router.post(`${base}/posts`, ...requireMember, rules.createLimiter,
  rules.postCreateRules, validateRequest, feed.createPost);
router.get(`${base}/posts/:postId`, ...canRead, feed.getPost);
router.patch(`${base}/posts/:postId`, ...requireMember, rules.postUpdateRules, validateRequest, feed.updatePost);
router.delete(`${base}/posts/:postId`, ...signedIn, feed.deletePost);
router.patch(`${base}/posts/:postId/pin`, ...requireMember, rules.pinRules, validateRequest, feed.pinPost);
router.post(`${base}/posts/:postId/reaction`, ...requireMember, rules.reactionLimiter, feed.toggleReaction);

// ---------- Comments ----------
router.get(`${base}/posts/:postId/comments`, ...canRead, feed.listComments);
router.post(`${base}/posts/:postId/comments`, ...requireMember, rules.commentLimiter,
  rules.commentRules, validateRequest, feed.createComment);
router.patch(`${base}/posts/:postId/comments/:commentId`, ...requireMember,
  rules.commentRules, validateRequest, feed.updateComment);
router.delete(`${base}/posts/:postId/comments/:commentId`, ...signedIn, feed.deleteComment);

// ---------- Help requests and Lost & Found ----------
const listings = [
  ['help-requests', listingController(HelpRequest, 'Help request', EMERGENCY_NOTICE), rules.helpRules],
  ['lost-found', listingController(LostFoundPost, 'Lost & Found post'), rules.lostFoundRules]
];
for (const [path, c, r] of listings) {
  router.get(`${base}/${path}`, ...canRead, c.list);
  router.post(`${base}/${path}`, ...requireMember, rules.createLimiter, r.create, validateRequest, c.create);
  router.get(`${base}/${path}/:itemId`, ...canRead, c.get);
  router.patch(`${base}/${path}/:itemId`, ...requireMember, r.update, validateRequest, c.update);
  router.delete(`${base}/${path}/:itemId`, ...signedIn, c.remove);
}

export default router;