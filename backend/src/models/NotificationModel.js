
import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    type: {
      type: String,
      enum: [
        'offer_approved',
        'offer_rejected',
        'offer_updated'
      ],
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    relatedOffer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      default: null
    },

    isRead: {
      type: Boolean,
      default: false,
      index: true
    },

    readAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export const Notification =
  mongoose.models.Notification ||
  mongoose.model('Notification', notificationSchema);
