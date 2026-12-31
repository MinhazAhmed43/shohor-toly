import { isImageLink } from '../utils/imageLink.js';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { PROOF_TYPES, VERIFICATION_METHODS } from '../models/NeighborhoodModels.js';

const text = (name, min, max, isUpdate) => {
  const chain = body(name);
  if (isUpdate) chain.optional();
  return chain.isString().bail().trim().isLength({ min, max })
    .withMessage(`${name} must be ${min}-${max} characters`);
};

const neighborhoodRules = (isUpdate) => [
  text('name', 2, 100, isUpdate),
  text('description', 10, 2000, isUpdate),
  text('ward', 1, 20, isUpdate),
  body('slug').optional({ values: 'falsy' }).isString().isLength({ max: 120 }),
  body('city').optional().isString().isLength({ max: 80 }),
  body('address').optional().isString().isLength({ max: 300 }),
  body('area').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid area'),
  body('coverImage').optional({ values: 'falsy' })
    .custom(isImageLink).withMessage('Cover image must be an https link')
];

export const neighborhoodCreateRules = neighborhoodRules(false);
export const neighborhoodUpdateRules = neighborhoodRules(true);
export const statusRules = [body('status').isIn(['active', 'inactive'])];
export const localAdminRules = [body('userId').isMongoId(), body('action').isIn(['assign', 'remove'])];
export const reviewRules = [
  body('action').isIn(['approve', 'reject', 'suspend', 'restore']),
  body('rejectionReason').optional().isString().isLength({ max: 500 })
];
export const verificationRules = [
  body('proofType').isIn(PROOF_TYPES),
  body('method').isIn(VERIFICATION_METHODS),
  body('note').optional().isString().isLength({ max: 500 })
];

export const membershipLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user._id), // per account, not per shared Wi-Fi IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again after an hour.' }
});