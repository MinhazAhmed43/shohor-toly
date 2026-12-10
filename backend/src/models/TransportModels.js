import mongoose from 'mongoose';

const reliabilityFields = {
  source: { type: String, required: true, default: 'Shohor Toly Demo Dataset' },
  lastVerifiedAt: { type: Date, default: null },
  dataStatus: {
    type: String,
    enum: ['verified', 'unverified', 'estimated', 'live_gps'],
    default: 'unverified'
  }
};

// G. Transport Routes Schema
const transportRouteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    transportType: {
      type: String,
      enum: ['bus', 'train', 'launch'],
      required: true,
      index: true
    },
    departureLocation: { type: String, required: true, trim: true, index: true },
    arrivalLocation: { type: String, required: true, trim: true, index: true },
    stops: [{ type: String, trim: true }],
    operator: { type: String, trim: true, default: null },
    routeDescription: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    ...reliabilityFields
  },
  { timestamps: true }
);

// H. Transport Stops Schema
const transportStopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },
    address: { type: String, default: '' },
    area: { type: String, default: 'Narayanganj', index: true },
    transportType: {
      type: String,
      enum: ['bus', 'train', 'launch'],
      required: true,
      index: true
    },
    ...reliabilityFields
  },
  { timestamps: true }
);

// I. Transport Schedules Schema
const transportScheduleSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },
    departureTime: { type: String, required: true },
    arrivalTime: { type: String, default: null },
    operatingDays: [{ type: String }],
    effectiveFrom: { type: Date, default: null },
    effectiveUntil: { type: Date, default: null },
    status: {
      type: String,
      enum: ['active', 'seasonal', 'suspended', 'demo'],
      default: 'demo'
    },
    ...reliabilityFields
  },
  { timestamps: true }
);

// J. Transport Fares Schema
const transportFareSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },
    fromStop: { type: String, required: true, trim: true },
    toStop: { type: String, required: true, trim: true },
    fare: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'BDT' },
    status: {
      type: String,
      enum: ['verified', 'unverified', 'estimated', 'demo'],
      default: 'demo'
    },
    ...reliabilityFields
  },
  { timestamps: true }
);

export const TransportRoute = mongoose.model('TransportRoute', transportRouteSchema);
export const TransportStop = mongoose.model('TransportStop', transportStopSchema);
export const TransportSchedule = mongoose.model('TransportSchedule', transportScheduleSchema);
export const TransportFare = mongoose.model('TransportFare', transportFareSchema);