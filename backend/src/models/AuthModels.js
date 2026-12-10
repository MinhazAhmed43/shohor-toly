
import mongoose from 'mongoose';

// --------------------------------------------------
// REFRESH TOKEN SESSION
// --------------------------------------------------

const refreshTokenSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    familyId: {
      type: String,
      required: true,
      index: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    revokedAt: {
      type: Date,
      default: null
    },

    revokedReason: {
      type: String,
      default: null
    },

    replacedByTokenHash: {
      type: String,
      default: null
    },

    userAgent: {
      type: String,
      default: 'Unknown Device'
    },

    ipAddress: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.tokenHash;
        delete ret.replacedByTokenHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

refreshTokenSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 86400 }
);

// --------------------------------------------------
// MERCHANT APPLICATION
// --------------------------------------------------

const merchantApplicationSchema = new mongoose.Schema(
  {
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      minlength: [2, 'Business name must be at least 2 characters'],
      maxlength: [120, 'Business name cannot exceed 120 characters']
    },

    businessCategory: {
      type: String,
      required: [true, 'Business category is required'],
      trim: true
    },

    businessAddress: {
      type: String,
      required: [true, 'Business address is required'],
      trim: true,
      maxlength: [250, 'Business address cannot exceed 250 characters']
    },

    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true
    },

    supportingInformation: {
      type: String,
      trim: true,
      maxlength: [1000, 'Supporting information cannot exceed 1000 characters'],
      default: ''
    },

    status: {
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
      default: null
    }
  },
  {
    timestamps: true
  }
);

// --------------------------------------------------
// MERCHANT NOTIFICATION
// --------------------------------------------------

const merchantNotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    type: {
      type: String,
      enum: ['business', 'application', 'system', 'offer'],
      default: 'business'
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

merchantNotificationSchema.index({
  recipient: 1,
  createdAt: -1
});

// --------------------------------------------------
// MODEL EXPORTS
// --------------------------------------------------

export const RefreshTokenSession =
  mongoose.models.RefreshTokenSession ||
  mongoose.model('RefreshTokenSession', refreshTokenSessionSchema);

export const MerchantApplication =
  mongoose.models.MerchantApplication ||
  mongoose.model('MerchantApplication', merchantApplicationSchema);

export const MerchantNotification =
  mongoose.models.MerchantNotification ||
  mongoose.model('MerchantNotification', merchantNotificationSchema);
