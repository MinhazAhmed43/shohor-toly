import mongoose from 'mongoose';

const { Schema } = mongoose;

export const PLACE_CATEGORIES = [
  'hospital', 'clinic', 'pharmacy', 'school', 'mosque', 'market', 'park', 'transport'
];

const schema = new Schema(
  {
    neighborhood: { type: Schema.Types.ObjectId, ref: 'Neighborhood', required: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: PLACE_CATEGORIES, required: true },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    location: {
      latitude: { type: Number, required: true, min: -90, max: 90 },
      longitude: { type: Number, required: true, min: -180, max: 180 }
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);
schema.index({ neighborhood: 1, category: 1 });

export const NeighborhoodPlace =
  mongoose.models.NeighborhoodPlace || mongoose.model('NeighborhoodPlace', schema);