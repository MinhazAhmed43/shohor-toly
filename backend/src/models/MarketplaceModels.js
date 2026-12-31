import mongoose from 'mongoose';
import { isImageLink, PUBLIC_URL } from '../utils/imageLink.js';

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const optionalRef = (name) => ({ type: Schema.Types.ObjectId, ref: name, default: null });

export const LISTING_TYPES = ['sell', 'rent', 'exchange', 'service'];
export const PRODUCT_CATEGORIES = [
  'electronics', 'mobile', 'computer', 'furniture', 'home_appliance', 'clothing',
  'books', 'vehicle', 'sports', 'toys', 'tools', 'other'
];
export const SERVICE_CATEGORIES = [
  'electrician', 'plumber', 'tutor', 'mechanic', 'home_repair', 'cleaning',
  'delivery', 'computer_repair', 'other_service'
];
export const PRODUCT_CONDITIONS = ['new', 'used'];
export const RENT_PERIODS = ['hour', 'day', 'week', 'month'];
export const LISTING_STATUSES = ['active', 'paused', 'sold', 'removed'];
export const MAX_LISTING_IMAGES = 5;
export const MARKETPLACE_REPORT_REASONS = [
  'fake_listing', 'fraud_seller', 'misleading_price', 'inappropriate_image',
  'spam', 'prohibited', 'other'
];
export const MARKETPLACE_REPORT_STATUSES = ['pending', 'reviewing', 'resolved', 'dismissed'];

// Only photos uploaded to this server, not outside links
const isOwnUpload = (url) =>
  isImageLink(url) && (
    url.startsWith(`${PUBLIC_URL()}/uploads/`) ||
    (Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
      url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`))
  );

const moderationEntrySchema = new Schema(
  {
    action: { type: String, required: true, maxlength: 30 },
    by: ref('User'),
    note: { type: String, trim: true, maxlength: 500, default: '' },
    report: optionalRef('MarketplaceReport'),
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const listingSchema = new Schema(
  {
    owner: ref('User'),
    neighborhood: ref('Neighborhood'),
    type: { type: String, enum: LISTING_TYPES, required: true, immutable: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, required: true },
    images: {
      type: [String],
      default: [],
      validate: [
        { validator: (list) => list.length <= MAX_LISTING_IMAGES, message: `You can add up to ${MAX_LISTING_IMAGES} photos.` },
        { validator: (list) => list.every(isOwnUpload), message: 'Upload photos using the upload button.' }
      ]
    },
    price: { type: Number, min: 0, max: 100000000, default: null },
    condition: { type: String, enum: [...PRODUCT_CONDITIONS, null], default: null },
    rentPeriod: { type: String, enum: [...RENT_PERIODS, null], default: null },
    isAvailable: { type: Boolean, default: true }, // rent and service
    availabilityNote: { type: String, trim: true, maxlength: 200, default: '' },
    exchangeFor: { type: String, trim: true, maxlength: 300, default: '' },
    serviceArea: { type: String, trim: true, maxlength: 150, default: '' },

    status: { type: String, enum: LISTING_STATUSES, default: 'active' },
    removedBy: optionalRef('User'),
    removedByRole: { type: String, enum: ['owner', 'admin', null], default: null },
    removedAt: { type: Date, default: null },
    statusBeforeRemoval: { type: String, enum: ['active', 'paused', 'sold', null], default: null },
    moderationHistory: { type: [moderationEntrySchema], default: [], select: false }
  },
  { timestamps: true }
);

// Rules that depend on the listing type.
// Note: these run on create() and save(), not on findByIdAndUpdate().
listingSchema.pre('validate', function () {
  const isService = this.type === 'service';
  const categories = isService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES;
  if (this.category && !categories.includes(this.category)) {
    this.invalidate('category', 'Choose a valid category.');
  }
  if (['sell', 'rent'].includes(this.type) && this.price == null) {
    this.invalidate('price', 'Price is required.');
  }
  if (this.type === 'sell' && !this.condition) {
    this.invalidate('condition', 'Choose New or Used.');
  }
  if (this.type === 'rent' && !this.rentPeriod) {
    this.invalidate('rentPeriod', 'Choose the rental period.');
  }
  if (this.type === 'exchange' && !this.exchangeFor) {
    this.invalidate('exchangeFor', 'Write what you want in exchange.');
  }
  if (this.status === 'sold' && !['sell', 'exchange'].includes(this.type)) {
    this.invalidate('status', 'Only sale and exchange listings can be marked as sold.');
  }

  // Drop values that do not belong to this type
  if (this.type === 'exchange') this.price = null;
  if (this.type !== 'rent') this.rentPeriod = null;
  if (this.type !== 'exchange') this.exchangeFor = '';
  if (isService) this.condition = null;
  else this.serviceArea = '';
});

listingSchema.index({ status: 1, type: 1, createdAt: -1 });
listingSchema.index({ status: 1, type: 1, category: 1, createdAt: -1 });
listingSchema.index({ status: 1, type: 1, price: 1 });
listingSchema.index({ neighborhood: 1, status: 1, type: 1, createdAt: -1 });
listingSchema.index({ owner: 1, status: 1, createdAt: -1 });

const historySchema = new Schema(
  {
    status: { type: String, enum: MARKETPLACE_REPORT_STATUSES, required: true },
    action: { type: String, maxlength: 30, default: '' },
    by: ref('User'),
    note: { type: String, trim: true, maxlength: 500, default: '' },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const reportSchema = new Schema(
  {
    listing: ref('MarketplaceListing'),
    neighborhood: ref('Neighborhood'), // copied from the listing, limits local admins
    seller: ref('User'),
    reporter: ref('User'),
    titleSnapshot: { type: String, maxlength: 150, default: '' },
    reason: { type: String, enum: MARKETPLACE_REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: MARKETPLACE_REPORT_STATUSES, default: 'pending' },
    reviewedBy: optionalRef('User'),
    reviewedAt: { type: Date, default: null },
    history: { type: [historySchema], default: [] }
  },
  { timestamps: true }
);
reportSchema.index({ reporter: 1, listing: 1 }, { unique: true });
reportSchema.index({ neighborhood: 1, status: 1, createdAt: -1 });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ seller: 1, createdAt: -1 });

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const MarketplaceListing = model('MarketplaceListing', listingSchema);
export const MarketplaceReport = model('MarketplaceReport', reportSchema);