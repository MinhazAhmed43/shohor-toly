import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  LISTING_TYPES, MAX_LISTING_IMAGES, MARKETPLACE_REPORT_REASONS
} from '../models/MarketplaceModels.js';

const required = (field, min, max) =>
  body(field).isString().bail().trim().isLength({ min, max })
    .withMessage(`${field} must be ${min}-${max} characters`);
const optionalText = (field, max) =>
  body(field).optional().isString().bail().trim().isLength({ max })
    .withMessage(`${field} can be up to ${max} characters`);

// Fields that may be empty depend on the listing type; the model checks that
const shared = [
  body('price').optional({ values: 'null' }).isFloat({ min: 0, max: 100000000 })
    .withMessage('Enter a valid price').toFloat(),
  body('condition').optional({ values: 'null' }).isString(),
  body('rentPeriod').optional({ values: 'null' }).isString(),
  body('isAvailable').optional().isBoolean({ strict: true }),
  optionalText('availabilityNote', 200),
  optionalText('exchangeFor', 300),
  optionalText('serviceArea', 150),
  body('images').optional().isArray({ max: MAX_LISTING_IMAGES })
    .withMessage(`You can add up to ${MAX_LISTING_IMAGES} photos`),
  body('images.*').isString()
];

export const createRules = [
  body('neighborhood').isMongoId().withMessage('Choose a neighborhood'),
  body('type').isIn(LISTING_TYPES).withMessage('Invalid listing type'),
  required('title', 3, 150),
  required('description', 1, 2000),
  required('category', 1, 40),
  ...shared
];

export const updateRules = [
  required('title', 3, 150).optional(),
  required('description', 1, 2000).optional(),
  required('category', 1, 40).optional(),
  ...shared
];

export const statusRules = [
  body('status').isIn(['active', 'paused', 'sold']).withMessage('Invalid status')
];

export const reportRules = [
  body('reason').isIn(MARKETPLACE_REPORT_REASONS).withMessage('Choose a reason'),
  optionalText('details', 1000)
];
export const reviewRules = [
  body('action').isIn(['review', 'resolve', 'dismiss', 'remove']).withMessage('Invalid action'),
  optionalText('note', 500)
];
export const listingModerationRules = [
  body('action').isIn(['remove', 'restore']).withMessage('Invalid action'),
  optionalText('note', 500)
];

// Per user, so it must run after authentication
export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'You are doing that too often. Please try again later.' }
});