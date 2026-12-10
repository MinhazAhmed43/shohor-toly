
import mongoose from 'mongoose';

// --------------------------------------------------
// BUSINESS MODEL
// --------------------------------------------------

const businessSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },

    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },

    subCategory: {
      type: String,
      trim: true,
      default: null
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    area: {
      type: String,
      required: true,
      trim: true,
      index: true
    },

    city: {
      type: String,
      default: 'Narayanganj',
      trim: true
    },

    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },

    phone: { type: String, default: null, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true },
    website: { type: String, default: null, trim: true },

    openingHours: [
      {
        day: String,
        open: String,
        close: String,
        isClosed: { type: Boolean, default: false }
      }
    ],

    amenities: [{ type: String }],
    images: [{ type: String }],
    logo: { type: String, default: null },

    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: null
    },

    reviewCount: {
      type: Number,
      default: 0,
      min: 0
    },

    verificationStatus: {
      type: String,
      enum: ['demo', 'pending', 'verified', 'rejected', 'suspended'],
      default: 'pending',
      index: true
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewedAt: { type: Date, default: null },
    suspendedAt: { type: Date, default: null },
    archivedAt: { type: Date, default: null, index: true }
  },
  { timestamps: true }
);

businessSchema.index({
  name: 'text',
  description: 'text',
  category: 'text',
  area: 'text'
});

businessSchema.index({ owner: 1, createdAt: -1 });

// --------------------------------------------------
// OFFER MODEL
// --------------------------------------------------

const offerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },

    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },

    offerType: {
      type: String,
      enum: [
        'percentage',
        'flat',
        'buy_one_get_one',
        'combo',
        'festival',
        'limited_time'
      ],
      required: true,
      index: true
    },

    discountValue: {
      type: String,
      default: null,
      trim: true
    },

    originalPrice: {
      type: Number,
      min: 0,
      default: null
    },

    discountedPrice: {
      type: Number,
      min: 0,
      default: null
    },

    couponCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
      maxlength: 50
    },

    applicableProducts: [{ type: String }],

    termsAndConditions: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    validFrom: {
      type: Date,
      required: true
    },

    validUntil: {
      type: Date,
      required: true,
      index: true
    },

    image: {
      type: String,
      default: null
    },

    isFeatured: {
      type: Boolean,
      default: false
    },

    status: {
      type: String,
      enum: ['draft', 'active', 'expired', 'suspended'],
      default: 'active',
      index: true
    },

    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500
    }
  },
  { timestamps: true }
);

// Prevent an offer from having an expiry date before its start date.
offerSchema.pre('validate', function () {
  if (
    this.validFrom &&
    this.validUntil &&
    this.validUntil <= this.validFrom
  ) {
    this.invalidate(
      'validUntil',
      'Offer expiry date must be after the start date.'
    );
  }
});

// Useful indexes for public and admin offer queries.
offerSchema.index({
  business: 1,
  approvalStatus: 1,
  status: 1
});

offerSchema.index({
  approvalStatus: 1,
  validUntil: 1
});

offerSchema.index({
  status: 1,
  validFrom: 1,
  validUntil: 1
});

// --------------------------------------------------
// REVIEW MODEL
// --------------------------------------------------

const reviewSchema = new mongoose.Schema(
  {
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewerName: {
      type: String,
      default: 'Demo Citizen',
      trim: true
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: ['demo', 'pending', 'approved', 'rejected'],
      default: 'demo'
    }
  },
  { timestamps: true }
);

// --------------------------------------------------
// MODEL EXPORTS
// --------------------------------------------------

export const Business =
  mongoose.models.Business ||
  mongoose.model('Business', businessSchema);

export const Offer =
  mongoose.models.Offer ||
  mongoose.model('Offer', offerSchema);

export const Review =
  mongoose.models.Review ||
  mongoose.model('Review', reviewSchema);
