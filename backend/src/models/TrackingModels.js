import mongoose from 'mongoose';
import { TRANSPORT_TYPES } from './TransportModels.js';
import { TRACKING_CONFIG, OPERATIONAL_STATUSES, MANUAL_STATUSES } from '../config/trackingConfig.js';

export { OPERATIONAL_STATUSES, MANUAL_STATUSES };

// --------------------------------------------------
// L. Vehicles (one bus, train or launch that can be tracked)
//    The vehicle only keeps the LATEST GPS position. The full history is stored separately.
// --------------------------------------------------
const lastGpsSchema = new mongoose.Schema(
  {
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    speedKmh: { type: Number, min: 0, default: null },
    heading: { type: Number, min: 0, max: 360, default: null },
    accuracyMeters: { type: Number, min: 0, default: null },
    recordedAt: { type: Date, default: null }, // time reported by the device
    receivedAt: { type: Date, default: null } // time the server accepted it
  },
  { _id: false }
);

const transportVehicleSchema = new mongoose.Schema(
  {
    vehicleCode: { type: String, required: true, trim: true, maxlength: 40 },
    registrationNumber: { type: String, trim: true, default: '', maxlength: 40 },
    transportType: { type: String, enum: TRANSPORT_TYPES, required: true, index: true },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportRoute',
      required: true,
      index: true
    },

    // Archived vehicles are hidden from the public but keep all their history
    isActive: { type: Boolean, default: true, index: true },

    // Switches GPS reception on/off. Manual updates still work when it is off.
    trackingEnabled: { type: Boolean, default: true },

    operationalStatus: { type: String, enum: OPERATIONAL_STATUSES, default: 'in_service' },
    operationalChangedAt: { type: Date, default: null },

    // Device credential. Only a hash is stored and it is never sent to any client.
    deviceKeyHash: { type: String, default: null, select: false },
    deviceKeyHint: { type: String, default: '' }, // last 4 characters, helps the admin to recognise the key
    deviceKeyCreatedAt: { type: Date, default: null },
    deviceKeyLastUsedAt: { type: Date, default: null },

    lastGps: { type: lastGpsSchema, default: () => ({}) },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

// Codes and registration numbers must be unique (capital/small letters do not matter)
const caseInsensitive = { locale: 'en', strength: 2 };
transportVehicleSchema.index({ vehicleCode: 1 }, { unique: true, collation: caseInsensitive });
transportVehicleSchema.index(
  { registrationNumber: 1 },
  {
    unique: true,
    collation: caseInsensitive,
    partialFilterExpression: { registrationNumber: { $gt: '' } }
  }
);

// --------------------------------------------------
// M. Tracking history (GPS positions and manual status updates)
// --------------------------------------------------
const revisionSchema = new mongoose.Schema(
  {
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    editedAt: { type: Date, default: Date.now },
    previous: {
      status: String,
      stopKey: String,
      stopName: String,
      delayMinutes: Number,
      note: String,
      recordedAt: Date
    }
  },
  { _id: false }
);

const transportTrackingUpdateSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportVehicle',
      required: true
    },
    // The route at the time of the update (stays correct even if the vehicle is moved later)
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'TransportRoute', required: true, index: true },

    source: { type: String, enum: ['gps', 'manual'], required: true },
    status: { type: String, enum: ['position', ...MANUAL_STATUSES], required: true },

    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    speedKmh: { type: Number, min: 0, default: null },
    heading: { type: Number, min: 0, max: 360, default: null },
    accuracyMeters: { type: Number, min: 0, default: null },

    // Manual updates: the stop (a stop id, or "start" / "end") and its name
    stopKey: { type: String, default: null },
    stopName: { type: String, default: '', maxlength: 160 },
    delayMinutes: { type: Number, min: 0, max: 1440, default: null },
    note: { type: String, trim: true, default: '', maxlength: 300 },

    recordedAt: { type: Date, required: true }, // when it happened
    receivedAt: { type: Date, default: Date.now }, // when the server stored it
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Corrections of manual updates. Nothing is deleted, wrong updates are only marked.
    voided: { type: Boolean, default: false },
    voidReason: { type: String, trim: true, default: '', maxlength: 300 },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    voidedAt: { type: Date, default: null },
    editCount: { type: Number, default: 0 },
    revisions: { type: [revisionSchema], default: [] }
  },
  { timestamps: true }
);

transportTrackingUpdateSchema.index({ vehicle: 1, recordedAt: -1 });
transportTrackingUpdateSchema.index({ vehicle: 1, source: 1, recordedAt: -1 });

// GPS points are deleted automatically after the retention time. Manual updates are kept.
transportTrackingUpdateSchema.index(
  { receivedAt: 1 },
  {
    expireAfterSeconds: Math.round(TRACKING_CONFIG.gpsRetentionDays * 24 * 60 * 60),
    partialFilterExpression: { source: 'gps' }
  }
);

export const TransportVehicle = mongoose.model('TransportVehicle', transportVehicleSchema);
export const TransportTrackingUpdate = mongoose.model(
  'TransportTrackingUpdate',
  transportTrackingUpdateSchema
);