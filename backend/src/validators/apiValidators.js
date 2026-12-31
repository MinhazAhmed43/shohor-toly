import { isImageLink } from '../utils/imageLink.js';
import { body, query } from 'express-validator';
import {
  TRANSPORT_TYPES,
  WEEK_DAYS,
  PASSENGER_CATEGORIES,
  TIME_24H_REGEX
} from '../models/TransportModels.js';
import { MANUAL_STATUSES, OPERATIONAL_STATUSES } from '../config/trackingConfig.js';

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

// --------------------------------------------------
// TRANSPORT VALIDATION (Phase 9)
// --------------------------------------------------

const DATA_STATUSES = ['verified', 'unverified', 'estimated'];
const SCHEDULE_STATUSES = ['active', 'seasonal', 'suspended'];

// Create: field is required. Update: field is checked only if it was sent.
function field(name, isUpdate) {
  const chain = body(name);
  return isUpdate ? chain.optional() : chain;
}

const lower = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value);

function buildRouteRules(isUpdate) {
  const rules = [
    field('name', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Route name is required')
      .isLength({ max: 160 })
      .withMessage('Route name cannot exceed 160 characters'),

    field('transportType', isUpdate)
      .customSanitizer(lower)
      .isIn(TRANSPORT_TYPES)
      .withMessage('Transport type must be bus, train or launch'),

    field('departureLocation', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Starting location is required')
      .isLength({ max: 160 })
      .withMessage('Starting location is too long'),

    field('arrivalLocation', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Destination is required')
      .isLength({ max: 160 })
      .withMessage('Destination is too long'),

    body('operator')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Operator must be text')
      .trim()
      .isLength({ max: 160 })
      .withMessage('Operator name cannot exceed 160 characters'),

    body('routeDescription')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Route description must be text')
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Route description cannot exceed 2000 characters'),

    body('estimatedDurationMinutes')
      .optional({ values: 'null' })
      .isInt({ min: 1, max: 2880 })
      .withMessage('Estimated duration must be between 1 and 2880 minutes')
      .toInt(),

    body('image')
      .optional({ values: 'falsy' })
      .custom((v) => isImageLink(v) || /^http:\/\/[^\s\/]+\.\S+$/.test(v))
      .withMessage('Route image must be a valid http/https URL'),

    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be true or false')
      .toBoolean(),

    body('dataStatus')
      .optional()
      .isIn(DATA_STATUSES)
      .withMessage('Invalid data status')
  ];

  if (!isUpdate) {
    rules.push(
      body('arrivalLocation').custom((value, { req }) => {
        const from = String(req.body.departureLocation || '').trim().toLowerCase();
        const to = String(value || '').trim().toLowerCase();
        if (from && to && from === to) {
          throw new Error('Starting location and destination cannot be the same');
        }
        return true;
      })
    );
  }

  return rules;
}

function buildStopRules(isUpdate) {
  const rules = [
    field('name', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Stop name is required')
      .isLength({ max: 160 })
      .withMessage('Stop name cannot exceed 160 characters'),

    field('order', isUpdate)
      .isInt({ min: 1 })
      .withMessage('Stop order must be a whole number starting from 1')
      .toInt(),

    body('area')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Area must be text')
      .trim()
      .isLength({ max: 120 })
      .withMessage('Area cannot exceed 120 characters'),

    body('address')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Address must be text')
      .trim()
      .isLength({ max: 300 })
      .withMessage('Address cannot exceed 300 characters'),

    body('location.latitude')
      .optional({ values: 'null' })
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude must be between -90 and 90')
      .toFloat(),

    body('location.longitude')
      .optional({ values: 'null' })
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude must be between -180 and 180')
      .toFloat()
  ];

  if (!isUpdate) {
    rules.unshift(
      body('route').isMongoId().withMessage('Valid route ID is required')
    );
  }

  return rules;
}

function buildScheduleRules(isUpdate) {
  const rules = [
    field('departureLocation', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Departure location is required')
      .isLength({ max: 160 })
      .withMessage('Departure location is too long'),

    field('destination', isUpdate)
      .trim()
      .notEmpty()
      .withMessage('Destination is required')
      .isLength({ max: 160 })
      .withMessage('Destination is too long'),

    field('departureTime', isUpdate)
      .trim()
      .matches(TIME_24H_REGEX)
      .withMessage('Departure time must be in HH:mm (24-hour) format, e.g. 08:30'),

    body('arrivalTime')
      .optional({ values: 'falsy' })
      .trim()
      .matches(TIME_24H_REGEX)
      .withMessage('Arrival time must be in HH:mm (24-hour) format, e.g. 10:15'),

    field('operatingDays', isUpdate)
      .isArray({ min: 1 })
      .withMessage('Select at least one operating day'),

    body('operatingDays.*')
      .customSanitizer(lower)
      .isIn(WEEK_DAYS)
      .withMessage('Operating days must be valid weekday names'),

    body('status')
      .optional()
      .isIn(SCHEDULE_STATUSES)
      .withMessage('Invalid schedule status'),

    body('effectiveFrom')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('Effective-from must be a valid date'),

    body('effectiveUntil')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('Effective-until must be a valid date')
      .custom((value, { req }) => {
        const from = req.body.effectiveFrom;
        if (from && new Date(value) < new Date(from)) {
          throw new Error('Effective-until cannot be before effective-from');
        }
        return true;
      }),

    body('notes')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Notes must be text')
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters'),

    body('dataStatus')
      .optional()
      .isIn(DATA_STATUSES)
      .withMessage('Invalid data status')
  ];

  if (!isUpdate) {
    rules.unshift(
      body('route').isMongoId().withMessage('Valid route ID is required')
    );
  }

  return rules;
}

function buildFareRules(isUpdate) {
  const rules = [
    field('fromStop', isUpdate)
      .isMongoId()
      .withMessage('Valid starting stop is required'),

    field('toStop', isUpdate)
      .isMongoId()
      .withMessage('Valid destination stop is required'),

    field('fare', isUpdate)
      .isFloat({ min: 0, max: 100000 })
      .withMessage('Fare must be a non-negative amount in BDT')
      .toFloat(),

    body('passengerCategory')
      .optional({ values: 'falsy' })
      .customSanitizer(lower)
      .isIn(PASSENGER_CATEGORIES)
      .withMessage('Invalid passenger category'),

    body('notes')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Notes must be text')
      .trim()
      .isLength({ max: 300 })
      .withMessage('Notes cannot exceed 300 characters'),

    body('dataStatus')
      .optional()
      .isIn(DATA_STATUSES)
      .withMessage('Invalid data status')
  ];

  if (!isUpdate) {
    rules.unshift(
      body('route').isMongoId().withMessage('Valid route ID is required')
    );
    rules.push(
      body('toStop').custom((value, { req }) => {
        if (value && String(value) === String(req.body.fromStop)) {
          throw new Error('Starting stop and destination stop must be different');
        }
        return true;
      })
    );
  }

  return rules;
}

export const transportRouteCreateRules = buildRouteRules(false);
export const transportRouteUpdateRules = buildRouteRules(true);
export const transportStopCreateRules = buildStopRules(false);
export const transportStopUpdateRules = buildStopRules(true);
export const transportScheduleCreateRules = buildScheduleRules(false);
export const transportScheduleUpdateRules = buildScheduleRules(true);
export const transportFareCreateRules = buildFareRules(false);
export const transportFareUpdateRules = buildFareRules(true);

// --------------------------------------------------
// TRANSPORT ROUTE REQUEST VALIDATION (users ask the admin to add their route)
// --------------------------------------------------

export const transportRequestRules = [
  body('contactPhone')
    .trim()
    .notEmpty()
    .withMessage('Contact phone number is required')
    .matches(/^[0-9+\-\s()]{6,30}$/)
    .withMessage('Enter a valid phone number'),

  body('contactEmail')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Enter a valid contact email')
    .isLength({ max: 120 })
    .withMessage('Contact email is too long'),

  body('transportType')
    .customSanitizer(lower)
    .isIn(TRANSPORT_TYPES)
    .withMessage('Transport type must be bus, train or launch'),

  body('name')
    .trim()
    .notEmpty()
    .withMessage('Route name is required')
    .isLength({ max: 160 })
    .withMessage('Route name cannot exceed 160 characters'),

  body('operator')
    .trim()
    .notEmpty()
    .withMessage('Company / operator name is required')
    .isLength({ max: 160 })
    .withMessage('Operator name cannot exceed 160 characters'),

  body('departureLocation')
    .trim()
    .notEmpty()
    .withMessage('Starting location is required')
    .isLength({ max: 160 })
    .withMessage('Starting location is too long'),

  body('arrivalLocation')
    .trim()
    .notEmpty()
    .withMessage('Destination is required')
    .isLength({ max: 160 })
    .withMessage('Destination is too long')
    .custom((value, { req }) => {
      const from = String(req.body.departureLocation || '').trim().toLowerCase();
      if (from && from === String(value || '').trim().toLowerCase()) {
        throw new Error('Starting location and destination cannot be the same');
      }
      return true;
    }),

  body('routeDescription')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Route description must be text')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Route description cannot exceed 2000 characters'),

  body('estimatedDurationMinutes')
    .optional({ values: 'null' })
    .isInt({ min: 1, max: 2880 })
    .withMessage('Estimated duration must be between 1 and 2880 minutes')
    .toInt(),

  body('stops')
    .isArray({ min: 2, max: 40 })
    .withMessage('Add the starting point and destination (2 to 40 stops in total)'),

  body('stops.*.name')
    .trim()
    .notEmpty()
    .withMessage('Every stop needs a name')
    .isLength({ max: 160 })
    .withMessage('Stop name is too long'),

  body('stops.*.area')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Stop area must be text')
    .trim()
    .isLength({ max: 120 })
    .withMessage('Stop area is too long'),

  body('stops.*.latitude')
    .optional({ values: 'null' })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90')
    .toFloat(),

  body('stops.*.longitude')
    .optional({ values: 'null' })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180')
    .toFloat(),

  body('schedules')
    .isArray({ min: 1, max: 30 })
    .withMessage('Add at least one schedule'),

  body('schedules.*.departureTime')
    .trim()
    .matches(TIME_24H_REGEX)
    .withMessage('Departure time must be in HH:mm (24-hour) format'),

  body('schedules.*.arrivalTime')
    .optional({ values: 'falsy' })
    .trim()
    .matches(TIME_24H_REGEX)
    .withMessage('Arrival time must be in HH:mm (24-hour) format'),

  body('schedules.*.operatingDays')
    .isArray({ min: 1 })
    .withMessage('Select at least one operating day for every schedule'),

  body('schedules.*.operatingDays.*')
    .customSanitizer(lower)
    .isIn(WEEK_DAYS)
    .withMessage('Operating days must be valid weekday names'),

  body('schedules.*.notes')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Schedule notes must be text')
    .trim()
    .isLength({ max: 300 })
    .withMessage('Schedule notes cannot exceed 300 characters'),

  body('fares')
    .optional()
    .isArray({ max: 100 })
    .withMessage('Fares must be a list (at most 100)'),

  body('fares.*.fromStop')
    .trim()
    .notEmpty()
    .withMessage('Every fare needs a starting stop'),

  body('fares.*.toStop')
    .trim()
    .notEmpty()
    .withMessage('Every fare needs a destination stop'),

  body('fares.*.fare')
    .isFloat({ min: 0, max: 100000 })
    .withMessage('Fare must be a non-negative amount in BDT')
    .toFloat(),

  body('fares.*.passengerCategory')
    .optional({ values: 'falsy' })
    .customSanitizer(lower)
    .isIn(PASSENGER_CATEGORIES)
    .withMessage('Invalid passenger category'),

  body('fares.*.notes')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Fare notes must be text')
    .trim()
    .isLength({ max: 300 })
    .withMessage('Fare notes cannot exceed 300 characters')
];

// --------------------------------------------------
// TRANSPORT SEARCH / DETAILS QUERY VALIDATION (Phase 10)
// --------------------------------------------------

const SEARCH_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const queryTypeRule = (name) =>
  query(name)
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Invalid transport type')
    .bail()
    .custom((value) => {
      const type = value.trim().toLowerCase();
      if (type !== 'all' && !TRANSPORT_TYPES.includes(type)) {
        throw new Error('Transport type must be all, bus, train or launch');
      }
      return true;
    });

const queryDateRule = query('date')
  .optional({ values: 'falsy' })
  .isString()
  .withMessage('Journey date must be text')
  .bail()
  .matches(SEARCH_DATE_REGEX)
  .withMessage('Journey date must be in YYYY-MM-DD format')
  .bail()
  .isISO8601({ strict: true })
  .withMessage('Journey date must be a real date');

const queryStopRule = (name) =>
  query(name)
    .optional({ values: 'falsy' })
    .isString()
    .withMessage(`${name} must be text`)
    .bail()
    .custom((value) => {
      if (value === 'start' || value === 'end' || /^[a-f\d]{24}$/i.test(value)) return true;
      throw new Error(`${name} must be a valid stop ID`);
    });

export const transportSearchQueryRules = [
  query('from')
    .isString()
    .withMessage('Starting location is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Starting location is required')
    .isLength({ max: 100 })
    .withMessage('Starting location is too long (maximum 100 characters)'),

  query('to')
    .isString()
    .withMessage('Destination is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Destination is required')
    .isLength({ max: 100 })
    .withMessage('Destination is too long (maximum 100 characters)'),

  queryTypeRule('transportType'),
  queryTypeRule('type'),
  queryDateRule
];

// Used by: route details, route schedules and route fares
export const transportRouteQueryRules = [
  queryStopRule('fromStop'),
  queryStopRule('toStop'),
  queryDateRule
];

// --------------------------------------------------
// VEHICLE TRACKING VALIDATION (Phase 11)
// The deeper checks (stops of the route, time limits) are done in utils/trackingHelpers.js
// --------------------------------------------------

const vehicleFieldRules = (isUpdate) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  return [
    field('vehicleCode')
      .isString()
      .withMessage('Vehicle code is required')
      .bail()
      .trim()
      .notEmpty()
      .withMessage('Vehicle code is required')
      .isLength({ max: 40 })
      .withMessage('Vehicle code cannot exceed 40 characters'),

    body('registrationNumber')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Registration number must be text')
      .bail()
      .trim()
      .isLength({ max: 40 })
      .withMessage('Registration number cannot exceed 40 characters'),

    field('route').isMongoId().withMessage('Choose a valid route')
  ];
};

export const vehicleCreateRules = [
  ...vehicleFieldRules(false),
  body('trackingEnabled').optional().isBoolean().withMessage('trackingEnabled must be true or false').toBoolean(),
  body('generateKey').optional().isBoolean().withMessage('generateKey must be true or false').toBoolean()
];

export const vehicleUpdateRules = vehicleFieldRules(true);

export const vehicleStatusRules = [
  body('operationalStatus')
    .optional()
    .isIn(OPERATIONAL_STATUSES)
    .withMessage('operationalStatus must be in_service or out_of_service'),
  body('trackingEnabled').optional().isBoolean().withMessage('trackingEnabled must be true or false').toBoolean(),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be text')
    .bail()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters')
];

const manualFieldRules = [
  body('stop')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Stop must be a stop ID')
    .bail()
    .isLength({ max: 30 })
    .withMessage('Stop is not valid'),
  body('delayMinutes')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 1440 })
    .withMessage('Delay must be whole minutes between 0 and 1440'),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be text')
    .bail()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters'),
  body('recordedAt')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Time must be a valid date and time')
];

export const manualUpdateCreateRules = [
  body('vehicle').isMongoId().withMessage('Choose a valid vehicle'),
  body('status').isIn(MANUAL_STATUSES).withMessage('Choose a valid status'),
  ...manualFieldRules
];

export const manualUpdateEditRules = [
  body('status').optional().isIn(MANUAL_STATUSES).withMessage('Choose a valid status'),
  body('voided').optional().isBoolean().withMessage('voided must be true or false').toBoolean(),
  body('voidReason')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Reason must be text')
    .bail()
    .isLength({ max: 300 })
    .withMessage('Reason cannot exceed 300 characters'),
  ...manualFieldRules
];

export const publicVehicleQueryRules = [
  query('routeId').optional({ values: 'falsy' }).isMongoId().withMessage('routeId must be a valid route ID'),
  query('transportType')
    .optional({ values: 'falsy' })
    .isIn(TRANSPORT_TYPES)
    .withMessage('Transport type must be bus, train or launch')
];

export const statusSummaryQueryRules = [
  query('routeIds')
    .isString()
    .withMessage('routeIds is required')
    .bail()
    .custom((value) => {
      const ids = value.split(',').map((id) => id.trim()).filter(Boolean);
      if (ids.length === 0 || ids.length > 30 || !ids.every((id) => /^[a-f\d]{24}$/i.test(id))) {
        throw new Error('Send between 1 and 30 valid route IDs');
      }
      return true;
    })
];

const pagingRules = [
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('page must be 1 or more'),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100')
];

export const vehicleHistoryQueryRules = [
  ...pagingRules,
  query('source').optional({ values: 'falsy' }).isIn(['gps', 'manual', 'all']).withMessage('source must be gps, manual or all'),
  query('includeVoided').optional({ values: 'falsy' }).isBoolean().withMessage('includeVoided must be true or false')
];

export const adminVehicleListQueryRules = [
  ...pagingRules,
  query('routeId').optional({ values: 'falsy' }).isMongoId().withMessage('routeId must be a valid route ID'),
  query('status').optional({ values: 'falsy' }).isIn(['active', 'archived', 'all']).withMessage('status must be active, archived or all'),
  query('search').optional({ values: 'falsy' }).isString().isLength({ max: 60 }).withMessage('Search text is too long')
];