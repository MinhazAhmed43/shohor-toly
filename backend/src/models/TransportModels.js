import mongoose from 'mongoose';

// --------------------------------------------------
// Shared constants (validators and controllers import these too)
// --------------------------------------------------
export const TRANSPORT_TYPES = ['bus', 'train', 'launch'];

export const WEEK_DAYS = [
  'saturday',
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday'
];

export const PASSENGER_CATEGORIES = ['general', 'student', 'child', 'senior'];

// 24-hour time like 08:00, 14:30, 23:59
export const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const reliabilityFields = {
  source: { type: String, required: true, default: 'Shohor Toly Admin' },
  lastVerifiedAt: { type: Date, default: null },
  dataStatus: {
    type: String,
    enum: ['verified', 'unverified', 'estimated'],
    default: 'unverified'
  }
};

// --------------------------------------------------
// G. Transport Routes
// --------------------------------------------------
const transportRouteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    transportType: {
      type: String,
      enum: TRANSPORT_TYPES,
      required: true,
      index: true
    },
    departureLocation: { type: String, required: true, trim: true, index: true },
    arrivalLocation: { type: String, required: true, trim: true, index: true },
    operator: { type: String, trim: true, default: null },
    routeDescription: { type: String, trim: true, default: '', maxlength: 2000 },
    estimatedDurationMinutes: { type: Number, min: 1, max: 2880, default: null },
    image: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    ...reliabilityFields
  },
  { timestamps: true }
);

// --------------------------------------------------
// H. Transport Stops (each stop belongs to ONE route, in a fixed order)
// --------------------------------------------------
const transportStopSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },
    order: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Stop order must be a whole number.'
      }
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    area: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    location: {
      latitude: { type: Number, min: -90, max: 90, default: null },
      longitude: { type: Number, min: -180, max: 180, default: null }
    },
    ...reliabilityFields
  },
  { timestamps: true }
);

// Two stops of the same route cannot share the same order number
transportStopSchema.index({ route: 1, order: 1 }, { unique: true });

// --------------------------------------------------
// I. Transport Schedules
// --------------------------------------------------
const transportScheduleSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },
    departureLocation: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    departureTime: {
      type: String,
      required: true,
      match: [TIME_24H_REGEX, 'Departure time must be in HH:mm (24-hour) format.']
    },
    arrivalTime: {
      type: String,
      default: null,
      match: [TIME_24H_REGEX, 'Arrival time must be in HH:mm (24-hour) format.']
    },
    operatingDays: {
      type: [{ type: String, enum: WEEK_DAYS }],
      validate: {
        validator: (days) =>
          Array.isArray(days) && days.length > 0 && new Set(days).size === days.length,
        message: 'Select at least one operating day (no duplicates).'
      }
    },
    effectiveFrom: { type: Date, default: null },
    effectiveUntil: { type: Date, default: null },
    status: {
      type: String,
      enum: ['active', 'seasonal', 'suspended'],
      default: 'active'
    },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    ...reliabilityFields
  },
  { timestamps: true }
);

transportScheduleSchema.pre('validate', function checkDates(next) {
  if (this.effectiveFrom && this.effectiveUntil && this.effectiveUntil < this.effectiveFrom) {
    this.invalidate('effectiveUntil', 'Effective-until date cannot be before effective-from date.');
  }
  next();
});

// --------------------------------------------------
// J. Transport Fares (between two stops of the same route)
// --------------------------------------------------
const transportFareSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },
    fromStop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportStop',
      required: true
    },
    toStop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportStop',
      required: true
    },
    fare: {
      type: Number,
      required: true,
      min: [0, 'Fare cannot be negative.'],
      validate: {
        validator: Number.isFinite,
        message: 'Fare must be a valid number.'
      }
    },
    currency: { type: String, default: 'BDT' },
    passengerCategory: {
      type: String,
      enum: PASSENGER_CATEGORIES,
      default: 'general'
    },
    notes: { type: String, trim: true, default: '', maxlength: 300 },
    ...reliabilityFields
  },
  { timestamps: true }
);

// Same stop pair + same passenger category cannot have two fares
transportFareSchema.index(
  { route: 1, fromStop: 1, toStop: 1, passengerCategory: 1 },
  { unique: true }
);

// --------------------------------------------------
// K. Transport Route Requests (submitted by users, reviewed by an admin)
//    Approving a request creates a real route, stops, schedules and fares.
// --------------------------------------------------
const requestStopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    area: { type: String, trim: true, default: '', maxlength: 120 },
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null }
  },
  { _id: false }
);

const requestScheduleSchema = new mongoose.Schema(
  {
    departureTime: { type: String, required: true, match: TIME_24H_REGEX },
    arrivalTime: { type: String, default: null, match: TIME_24H_REGEX },
    operatingDays: {
      type: [{ type: String, enum: WEEK_DAYS }],
      validate: {
        validator: (days) =>
          Array.isArray(days) && days.length > 0 && new Set(days).size === days.length,
        message: 'Select at least one operating day (no duplicates).'
      }
    },
    notes: { type: String, trim: true, default: '', maxlength: 300 }
  },
  { _id: false }
);

// Fares in a request use STOP NAMES (the real stop records are created when it is approved)
const requestFareSchema = new mongoose.Schema(
  {
    fromStop: { type: String, required: true, trim: true, maxlength: 160 },
    toStop: { type: String, required: true, trim: true, maxlength: 160 },
    fare: { type: Number, required: true, min: [0, 'Fare cannot be negative.'] },
    passengerCategory: { type: String, enum: PASSENGER_CATEGORIES, default: 'general' },
    notes: { type: String, trim: true, default: '', maxlength: 300 }
  },
  { _id: false }
);

const transportRouteRequestSchema = new mongoose.Schema(
  {
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true
    },
    contactPhone: { type: String, required: true, trim: true, maxlength: 30 },
    contactEmail: { type: String, trim: true, default: '', maxlength: 120 },

    transportType: { type: String, enum: TRANSPORT_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    operator: { type: String, required: true, trim: true, maxlength: 160 },
    departureLocation: { type: String, required: true, trim: true },
    arrivalLocation: { type: String, required: true, trim: true },
    routeDescription: { type: String, trim: true, default: '', maxlength: 2000 },
    estimatedDurationMinutes: { type: Number, min: 1, max: 2880, default: null },

    stops: {
      type: [requestStopSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length >= 2 && items.length <= 40,
        message: 'A request needs 2 to 40 stops (starting point and destination included).'
      }
    },
    schedules: {
      type: [requestScheduleSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length >= 1 && items.length <= 30,
        message: 'A request needs 1 to 30 schedules.'
      }
    },
    fares: {
      type: [requestFareSchema],
      default: [],
      validate: {
        validator: (items) => Array.isArray(items) && items.length <= 100,
        message: 'A request can have at most 100 fares.'
      }
    },

    reviewNote: { type: String, trim: true, default: '', maxlength: 500 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    approvedRoute: { type: mongoose.Schema.Types.ObjectId, ref: 'TransportRoute', default: null }
  },
  { timestamps: true }
);

transportRouteRequestSchema.index({ status: 1, createdAt: -1 });

export const TransportRoute = mongoose.model('TransportRoute', transportRouteSchema);
export const TransportStop = mongoose.model('TransportStop', transportStopSchema);
export const TransportSchedule = mongoose.model('TransportSchedule', transportScheduleSchema);
export const TransportFare = mongoose.model('TransportFare', transportFareSchema);
export const TransportRouteRequest = mongoose.model(
  'TransportRouteRequest',
  transportRouteRequestSchema
);