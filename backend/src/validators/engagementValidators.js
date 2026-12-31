import { isImageLink } from '../utils/imageLink.js';
import { body } from 'express-validator';
import { VISIBILITIES } from '../models/CommunityModels.js';
import {
  NOTICE_TYPES, NOTICE_LABELS, REPORT_TARGETS, REPORT_REASONS, MODERATION_ACTIONS
} from '../models/CommunityEngagementModels.js';
import { EVENT_CATEGORIES } from '../models/CivicModels.js';

const field = (name, optional) => (optional ? body(name).optional() : body(name));
const text = (name, min, max, optional) =>
  field(name, optional).isString().bail().trim().isLength({ min, max })
    .withMessage(`${name} must be ${min}-${max} characters`);
const visibility = body('visibility').optional().isIn(VISIBILITIES);

export const pollRules = [
  text('question', 5, 300),
  body('options').isArray({ min: 2, max: 8 }).withMessage('Give 2 to 8 options').bail()
    .custom((list) => new Set(list.map((o) => String(o).trim().toLowerCase())).size === list.length)
    .withMessage('Options must be different'),
  text('options.*', 1, 120),
  body('startsAt').optional().isISO8601(),
  body('endsAt').isISO8601().bail()
    .custom((end, { req }) => {
      const start = Math.max(Date.now(), new Date(req.body.startsAt || 0).getTime());
      return new Date(end).getTime() > start;
    })
    .withMessage('End time must be in the future and after the start time'),
  visibility
];
export const voteRules = [body('optionId').isMongoId()];

const noticeRules = (optional) => [
  text('title', 3, 160, optional),
  text('body', 5, 3000, optional),
  body('type').optional().isIn(NOTICE_TYPES),
  body('label').optional().isIn(NOTICE_LABELS),
  body('isPinned').optional().isBoolean({ strict: true }),
  body('expiresAt').optional({ values: 'null' }).isISO8601(),
  body('isApproved').optional().isBoolean({ strict: true }),
  visibility
];
export const noticeCreateRules = noticeRules(false);
export const noticeUpdateRules = noticeRules(true);

const eventRules = (optional) => [
  text('title', 3, 200, optional),
  text('description', 10, 5000, optional),
  field('category', optional).isIn(EVENT_CATEGORIES),
  text('venue', 2, 250, optional),
  field('startDate', optional).isISO8601(),
  field('endDate', optional).isISO8601(),
  body('images').optional().isArray({ max: 4 }),
  body('images.*').custom(isImageLink).withMessage('Invalid image'),
  body('status').optional().isIn(['upcoming', 'ongoing', 'completed', 'cancelled']),
  body('isPublished').optional().isBoolean({ strict: true }),
  visibility
];
export const eventCreateRules = eventRules(false);
export const eventUpdateRules = eventRules(true);

export const reportRules = [
  body('targetType').isIn(REPORT_TARGETS),
  body('targetId').isMongoId(),
  body('reason').isIn(REPORT_REASONS),
  body('details').optional().isString().isLength({ max: 1000 })
];
export const moderationRules = [
  body('action').isIn(MODERATION_ACTIONS),
  body('note').optional().isString().isLength({ max: 500 })
];