import mongoose from 'mongoose';

const { Schema } = mongoose;

const location = {
  latitude: { type: Number, default: null, min: -90, max: 90 },
  longitude: { type: Number, default: null, min: -180, max: 180 }
};
const text = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, default: '', ...extra });
const required = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, required: true, ...extra });
const userRef = { type: Schema.Types.ObjectId, ref: 'User', default: null };

export const REPORT_CATEGORIES = ['road_damage', 'waterlogging', 'garbage', 'drainage', 'streetlight', 'water_supply', 'traffic', 'safety', 'other'];
export const REPORT_STATUSES = ['pending', 'under_review', 'in_progress', 'resolved', 'rejected'];
export const EVENT_CATEGORIES = ['cultural', 'sports', 'education', 'community', 'public_meeting', 'festival', 'religious_social', 'volunteer', 'other'];
export const EMERGENCY_CATEGORIES = ['hospital', 'ambulance', 'police', 'fire_service', 'pharmacy', 'blood_donation', 'helpline', 'other'];
export const CITY_CATEGORIES = ['public_place', 'government_office', 'public_facility', 'tourist_historical', 'public_service', 'city_guide', 'other'];

const communityReportSchema = new Schema(
  {
    title: required(160),
    description: required(3000),
    category: { type: String, enum: REPORT_CATEGORIES, required: true, index: true },
    location,
    area: required(120, { index: true }),
    images: [{ type: String }],
    status: { type: String, enum: REPORT_STATUSES, default: 'pending', index: true },
    reportedBy: { ...userRef, index: true },
    adminResponse: text(2000),
    reviewedBy: userRef,
    source: { type: String, default: 'Community Submission' }
  },
  { timestamps: true }
);

const eventSchema = new Schema(
  {
    title: required(200),
    description: required(5000),
    category: { type: String, enum: EVENT_CATEGORIES, required: true, index: true },
    venue: required(250),
    area: text(120),
    location,
    startDate: { type: Date, required: true, index: true },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator(value) { return !this.startDate || value >= this.startDate; },
        message: 'End date must be after start date.'
      }
    },
    images: [{ type: String }],
    organizer: text(200),
    // Phase 14: null = city-wide event
    neighborhood: { type: Schema.Types.ObjectId, ref: 'Neighborhood', default: null, index: true },
    visibility: { type: String, enum: ['public', 'members_only'], default: 'public' },
    createdBy: userRef,
    contactInfo: text(200),
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled', 'demo'], default: 'upcoming' },
    isPublished: { type: Boolean, default: false, index: true },
    source: { type: String, default: 'Admin Entry' }
  },
  { timestamps: true }
);

const emergencyContactSchema = new Schema(
  {
    name: required(200),
    category: { type: String, enum: EMERGENCY_CATEGORIES, required: true, index: true },
    phone: required(40),
    altPhone: text(40),
    address: text(300),
    area: text(120),
    services: text(1000),
    openingHours: text(200),
    location,
    is24x7: { type: Boolean, default: false },
    verificationStatus: { type: String, enum: ['demo_placeholder', 'unverified', 'verified'], default: 'unverified' },
    lastVerifiedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    source: { type: String, default: 'Admin Entry' }
  },
  { timestamps: true }
);

const cityInformationSchema = new Schema(
  {
    title: required(200),
    description: required(5000),
    category: { type: String, enum: CITY_CATEGORIES, required: true, index: true },
    address: text(300),
    area: text(120),
    image: text(1000),
    location,
    contactInfo: text(200),
    isPublished: { type: Boolean, default: false, index: true }
  },
  { timestamps: true }
);

export const CommunityReport = mongoose.model('CommunityReport', communityReportSchema);
export const Event = mongoose.model('Event', eventSchema);
export const EmergencyContact = mongoose.model('EmergencyContact', emergencyContactSchema);
export const CityInformation = mongoose.model('CityInformation', cityInformationSchema);