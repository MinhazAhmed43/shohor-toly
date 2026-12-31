import { isImageLink } from '../utils/imageLink.js';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  POST_CATEGORIES, VISIBILITIES, HELP_CATEGORIES, HELP_STATUSES,
  LOST_FOUND_CATEGORIES, LOST_FOUND_STATUSES
} from '../models/CommunityModels.js';

// Bangladeshi mobile numbers, written in English or Bangla digits
const PHONE = /(?:\+?88[\s-]?)?01[3-9](?:[\s-]?\d){8}/;
const hasPhone = (value) =>
  PHONE.test(String(value).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)));

const field = (name, optional) => (optional ? body(name).optional() : body(name));
const text = (name, min, max, optional) =>
  field(name, optional).isString().bail().trim().isLength({ min, max })
    .withMessage(`${name} must be ${min}-${max} characters`);
const noPhone = (chain) =>
  chain.bail().custom((v) => !hasPhone(v)).withMessage('Do not share phone numbers in public text');
const https = { protocols: ['https'], require_protocol: true };

const postRules = (optional) => [
  text('content', 1, 3000, optional),
  body('category').optional().isIn(POST_CATEGORIES),
  body('visibility').optional().isIn(VISIBILITIES),
  body('images').optional().isArray({ max: 4 }).withMessage('At most 4 images'),
  body('images.*').custom(isImageLink).withMessage('Images must be https links')
];
export const postCreateRules = postRules(false);
export const postUpdateRules = postRules(true);
export const commentRules = [text('content', 1, 1000)];
export const pinRules = [body('isPinned').isBoolean({ strict: true })];

const listingRules = (categories, statuses, optional) => [
  noPhone(text('title', 3, 150, optional)),
  noPhone(text('description', 10, 2000, optional)),
  field('category', optional).isIn(categories),
  body('visibility').optional().isIn(VISIBILITIES),
  noPhone(text('approximateLocation', 0, 150, true)),
  body('image').optional({ values: 'falsy' }).custom(isImageLink).withMessage('Image must be an https link'),
  body('status').optional().isIn(statuses)
];
export const helpRules = {
  create: listingRules(HELP_CATEGORIES, HELP_STATUSES, false),
  update: listingRules(HELP_CATEGORIES, HELP_STATUSES, true)
};
export const lostFoundRules = {
  create: listingRules(LOST_FOUND_CATEGORIES, LOST_FOUND_STATUSES, false),
  update: listingRules(LOST_FOUND_CATEGORIES, LOST_FOUND_STATUSES, true)
};

// Per user, so it must run after authentication
const limiter = (limit) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'You are doing that too often. Please try again later.' }
});
export const createLimiter = limiter(10);
export const commentLimiter = limiter(30);
export const reactionLimiter = limiter(60);