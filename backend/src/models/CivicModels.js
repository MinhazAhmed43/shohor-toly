import mongoose from 'mongoose';

// K. Community Reports Schema
const communityReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['road_damage', 'waterlogging', 'garbage', 'drainage', 'streetlight', 'safety', 'other'],
      required: true,
      index: true
    },
    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },
    area: { type: String, required: true, trim: true, index: true },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'rejected'],
      default: 'pending',
      index: true
    },
    source: { type: String, default: 'Demo Citizen Submission' }
  },
  { timestamps: true }
);

// L. Events Schema
const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    venue: { type: String, required: true, trim: true },
    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true },
    images: [{ type: String }],
    organizer: { type: String, default: null },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled', 'demo'],
      default: 'demo'
    },
    source: { type: String, default: 'Shohor Toly Demo Dataset' }
  },
  { timestamps: true }
);

// M. Emergency Contacts Schema
const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['hospital', 'ambulance', 'police', 'fire_service', 'pharmacy', 'blood_donation', 'other'],
      required: true,
      index: true
    },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: '' },
    area: { type: String, default: 'Narayanganj' },
    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },
    is24x7: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['demo_placeholder', 'unverified', 'verified'],
      default: 'demo_placeholder'
    },
    source: { type: String, default: 'Phase 2/5 Demo Placeholder' },
    lastVerifiedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const CommunityReport = mongoose.model('CommunityReport', communityReportSchema);
export const Event = mongoose.model('Event', eventSchema);
export const EmergencyContact = mongoose.model('EmergencyContact', emergencyContactSchema);