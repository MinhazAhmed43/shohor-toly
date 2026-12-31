import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/securityMiddleware.js';
import { canRead, requireMember, loadAccess } from '../middleware/communityAccess.js';
import { createLimiter } from '../validators/communityValidators.js';
import * as rules from '../validators/engagementValidators.js';
import * as polls from '../controllers/neighborhoodPollController.js';
import * as board from '../controllers/neighborhoodNoticeEventController.js';
import * as mod from '../controllers/communityModerationController.js';

const router = Router();
const base = '/neighborhoods/:neighborhoodId';
const signedIn = [authenticateUser, loadAccess]; // handler checks owner or admin

router.get(`${base}/polls`, ...canRead, polls.listPolls);
router.post(`${base}/polls`, ...requireMember, createLimiter, rules.pollRules, validateRequest, polls.createPoll);
router.get(`${base}/polls/:pollId`, ...canRead, polls.getPoll);
router.post(`${base}/polls/:pollId/vote`, ...requireMember, rules.voteRules, validateRequest, polls.vote);
router.patch(`${base}/polls/:pollId/close`, ...requireMember, polls.closePoll);
router.delete(`${base}/polls/:pollId`, ...signedIn, polls.deletePoll);

router.get(`${base}/notices`, ...canRead, board.listNotices);
router.post(`${base}/notices`, ...requireMember, createLimiter, rules.noticeCreateRules, validateRequest, board.createNotice);
router.patch(`${base}/notices/:noticeId`, ...requireMember, rules.noticeUpdateRules, validateRequest, board.updateNotice);
router.delete(`${base}/notices/:noticeId`, ...requireMember, board.deleteNotice);

router.get(`${base}/events`, ...canRead, board.listEvents);
router.post(`${base}/events`, ...requireMember, createLimiter, rules.eventCreateRules, validateRequest, board.createEvent);
router.get(`${base}/events/:eventId`, ...canRead, board.getEvent);
router.patch(`${base}/events/:eventId`, ...requireMember, rules.eventUpdateRules, validateRequest, board.updateEvent);
router.delete(`${base}/events/:eventId`, ...requireMember, board.deleteEvent);

router.post(`${base}/reports`, ...requireMember, createLimiter, rules.reportRules, validateRequest, mod.createReport);
router.get(`${base}/reports`, ...requireMember, mod.listReports);
router.patch(`${base}/reports/:reportId`, ...requireMember, rules.moderationRules, validateRequest, mod.reviewReport);

export default router;