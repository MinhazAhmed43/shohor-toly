import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['offer_approved', 'offer_rejected', 'offer_updated', 'report_new', 'report_status', 'report_response',
        'neighborhood_request', 'neighborhood_approved', 'neighborhood_rejected', 'neighborhood_admin',
        'neighborhood_comment', 'neighborhood_reaction', 'neighborhood_status',
        'neighborhood_poll', 'neighborhood_event', 'neighborhood_notice', 'neighborhood_moderation',
        'chat_group_message', 'chat_private_message', 'chat_moderation',
        'marketplace_moderation', 'marketplace_report'],
      required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    relatedOffer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', default: null },
    relatedReport: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityReport', default: null },
    relatedNeighborhood: { type: mongoose.Schema.Types.ObjectId, ref: 'Neighborhood', default: null },
    relatedPost: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityPost', default: null },
    relatedConversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
    relatedListing: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketplaceListing', default: null },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null }
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);