
import { body } from 'express-validator';

// --------------------------------------------------
// BUSINESS VALIDATION
// --------------------------------------------------

export const businessValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Business name is required')
    .isLength({ max: 140 })
    .withMessage('Business name cannot exceed 140 characters'),

  body('slug')
    .trim()
    .notEmpty()
    .withMessage('Slug is required')
    .isSlug()
    .withMessage('A valid business slug is required'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),

  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required'),

  body('area')
    .trim()
    .notEmpty()
    .withMessage('Area is required'),

  body('verificationStatus')
    .optional()
    .isIn(['demo', 'pending', 'verified', 'rejected', 'suspended'])
    .withMessage('Invalid verification status')
];

// --------------------------------------------------
// OFFER VALIDATION
// --------------------------------------------------

export const offerValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Offer title is required')
    .isLength({ max: 160 })
    .withMessage('Offer title cannot exceed 160 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Offer description is required')
    .isLength({ max: 3000 })
    .withMessage('Offer description cannot exceed 3000 characters'),

  body('business')
    .isMongoId()
    .withMessage('Valid business ObjectId is required'),

  body('offerType')
    .isIn([
      'percentage',
      'flat',
      'buy_one_get_one',
      'combo',
      'festival',
      'limited_time'
    ])
    .withMessage('Invalid offerType'),

  body('discountValue')
    .optional({ nullable: true })
    .isString()
    .withMessage('Discount value must be text')
    .isLength({ max: 100 })
    .withMessage('Discount value cannot exceed 100 characters'),

  body('originalPrice')
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage('Original price must be a non-negative number'),

  body('discountedPrice')
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage('Discounted price must be a non-negative number'),

  body('couponCode')
    .optional({ nullable: true })
    .isString()
    .withMessage('Coupon code must be text')
    .isLength({ max: 50 })
    .withMessage('Coupon code cannot exceed 50 characters'),

  body('applicableProducts')
    .optional()
    .isArray()
    .withMessage('Applicable products must be an array'),

  body('termsAndConditions')
    .trim()
    .notEmpty()
    .withMessage('Terms and conditions are required')
    .isLength({ max: 2000 })
    .withMessage('Terms and conditions cannot exceed 2000 characters'),

  body('validFrom')
    .isISO8601()
    .withMessage('Valid validFrom date is required')
    .toDate(),

  body('validUntil')
    .isISO8601()
    .withMessage('Valid validUntil date is required')
    .toDate()
    .custom((value, { req }) => {
      const startDate = new Date(req.body.validFrom);
      const endDate = new Date(value);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        throw new Error('Invalid offer dates.');
      }

      if (endDate <= startDate) {
        throw new Error(
          'Offer expiry date must be after the start date.'
        );
      }

      return true;
    }),

  body('image')
    .optional({ nullable: true })
    .isString()
    .withMessage('Offer image must be a valid text URL')
];

// --------------------------------------------------
// COMMUNITY REPORT VALIDATION
// --------------------------------------------------

export const reportValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Report title is required')
    .isLength({ max: 160 }),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),

  body('category')
    .isIn([
      'road_damage',
      'waterlogging',
      'garbage',
      'drainage',
      'streetlight',
      'safety',
      'other'
    ])
    .withMessage('Invalid report category'),

  body('area')
    .trim()
    .notEmpty()
    .withMessage('Area is required')
];

// --------------------------------------------------
// REVIEW VALIDATION
// --------------------------------------------------

export const reviewValidationRules = [
  body('business')
    .isMongoId()
    .withMessage('Valid business ID is required'),

  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),

  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Review comment is required')
    .isLength({ max: 1000 })
];
