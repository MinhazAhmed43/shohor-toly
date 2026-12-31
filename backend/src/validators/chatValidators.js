import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { MESSAGE_MAX, CHAT_REACTIONS, MESSAGE_REPORT_REASONS } from '../models/ChatModels.js';

const text = body('text').isString().bail().trim().isLength({ min: 1, max: MESSAGE_MAX })
  .withMessage(`Message must be 1-${MESSAGE_MAX} characters`);

export const sendRules = [
  text,
  body('clientId').isString().bail().isLength({ min: 8, max: 64 }).withMessage('Invalid client ID')
];
export const editRules = [text];
export const reactionRules = [body('emoji').isIn(CHAT_REACTIONS)];

export const userRules = [body('userId').isMongoId().withMessage('Invalid user ID')];
export const reportRules = [
  body('reason').isIn(MESSAGE_REPORT_REASONS),
  body('details').optional().isString().isLength({ max: 1000 })
];

// Per user, so it must run after authentication
export const sendLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'You are sending messages too fast. Please wait a moment.' }
});

// Starting chats, blocking and reporting
export const actionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'You are doing that too often. Please try again later.' }
});

export const moderationRules = [
  body('action').isIn(['review', 'hide', 'restore', 'warn', 'dismiss']),
  body('note').optional().isString().isLength({ max: 500 })
];