import mongoose from 'mongoose';

const { Schema } = mongoose;
const userRef = { type: Schema.Types.ObjectId, ref: 'User', default: null };

export const MEMBERSHIP_STATUSES = ['pending', 'approved', 'rejected', 'suspended', 'left'];
export const MEMBERSHIP_ROLES = ['resident', 'local_admin'];
export const PROOF_TYPES = ['neighbor_reference', 'in_person', 'utility_bill_shown', 'other'];
export const VERIFICATION_METHODS = ['local_admin_visit', 'phone_call', 'neighbor_vouch'];

const neighborhoodSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    city: { type: String, trim: true, default: 'Narayanganj' },
    ward: { type: String, required: true, trim: true, maxlength: 20, index: true },
    area: { type: Schema.Types.ObjectId, ref: 'Area', default: null },
    address: { type: String, trim: true, maxlength: 300, default: '', select: false },
    coverImage: { type: String, trim: true, default: '' },
    createdBy: userRef,
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true }
  },
  { timestamps: true }
);

const membershipSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    neighborhood: { type: Schema.Types.ObjectId, ref: 'Neighborhood', required: true },
    status: { type: String, enum: MEMBERSHIP_STATUSES, default: 'pending' },
    membershipRole: { type: String, enum: MEMBERSHIP_ROLES, default: 'resident' },
    requestedAt: { type: Date, default: Date.now },
    reviewedBy: userRef,
    reviewedAt: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    showInDirectory: { type: Boolean, default: true },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: '' },
    verification: {
      proofType: { type: String, enum: PROOF_TYPES },
      method: { type: String, enum: VERIFICATION_METHODS },
      note: { type: String, trim: true, maxlength: 500 },
      submittedAt: Date
    }
  },
  { timestamps: true }
);

membershipSchema.index({ user: 1, neighborhood: 1 }, { unique: true });
membershipSchema.index({ neighborhood: 1, status: 1, createdAt: -1 });
membershipSchema.index({ neighborhood: 1, status: 1, approvedAt: -1 });

export const Neighborhood =
  mongoose.models.Neighborhood || mongoose.model('Neighborhood', neighborhoodSchema);
export const NeighborhoodMembership =
  mongoose.models.NeighborhoodMembership || mongoose.model('NeighborhoodMembership', membershipSchema);