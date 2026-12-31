import { isImageLink } from '../utils/imageLink.js';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { REPORT_CATEGORIES, REPORT_STATUSES } from '../models/CivicModels.js';

const field = (name, min, max, isUpdate) => {
  const chain = body(name);
  if (isUpdate) chain.optional();
  return chain.isString().bail().trim().isLength({ min, max })
    .withMessage(`${name} must be ${min}-${max} characters`);
};

const reportRules = (isUpdate) => {
  const category = body('category');
  if (isUpdate) category.optional();
  return [
    field('title', 5, 160, isUpdate),
    field('description', 10, 3000, isUpdate),
    field('area', 2, 120, isUpdate),
    category.isIn(REPORT_CATEGORIES).withMessage('Invalid report category'),
    body('location.latitude').optional({ values: 'null' }).isFloat({ min: -90, max: 90 }),
    body('location.longitude').optional({ values: 'null' }).isFloat({ min: -180, max: 180 }),
    body('images').optional().isArray({ max: 1 }).withMessage('Only one image is allowed'),
    body('images.*').custom(isImageLink)
      .withMessage('Image must be an https link')
  ];
};

export const reportCreateRules = reportRules(false);
export const reportUpdateRules = reportRules(true);

export const reportReviewRules = [
  body('status').optional().isIn(REPORT_STATUSES).withMessage('Invalid status'),
  body('adminResponse').optional().isString().bail().trim().isLength({ max: 2000 })
];

export const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many reports. Please try again after an hour.' }
});