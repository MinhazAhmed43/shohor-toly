import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/securityMiddleware.js';
import * as rules from '../validators/chatValidators.js';
import * as chat from '../controllers/chatController.js';
import * as direct from '../controllers/chatPrivateController.js';
import * as mod from '../controllers/chatModerationController.js';

// Mounted at /api/chat, so every route here needs login
const router = Router();
router.use(authenticateUser);

router.get('/conversations', chat.listConversations);
router.post('/groups/:neighborhoodId', chat.openGroup);

router.get('/conversations/:conversationId/messages', chat.listMessages);
router.post('/conversations/:conversationId/messages', rules.sendLimiter,
  rules.sendRules, validateRequest, chat.sendMessage);
router.post('/conversations/:conversationId/read', chat.markRead);

router.patch('/messages/:messageId', rules.sendLimiter, rules.editRules, validateRequest, chat.editMessage);
router.delete('/messages/:messageId', chat.deleteMessage);
router.post('/messages/:messageId/reaction', rules.sendLimiter,
  rules.reactionRules, validateRequest, chat.reactToMessage);

router.get('/users', direct.searchUsers);
router.post('/private', rules.actionLimiter, rules.userRules, validateRequest, direct.startPrivate);

router.get('/blocks', direct.listBlocks);
router.post('/blocks', rules.actionLimiter, rules.userRules, validateRequest, direct.blockUser);
router.delete('/blocks/:userId', direct.unblockUser);

router.post('/messages/:messageId/report', rules.actionLimiter,
  rules.reportRules, validateRequest, direct.reportMessage);

router.get('/reports', mod.listReports);
router.patch('/reports/:reportId', rules.moderationRules, validateRequest, mod.reviewReport);
router.get('/moderation-log', mod.listLog);

export default router;