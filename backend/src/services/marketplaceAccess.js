// Marketplace permission rules live here, so every controller uses the same checks
import mongoose from 'mongoose';
import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const idOf = (value) => String(value?._id || value);

export const isListingOwner = (user, listing) =>
  Boolean(user) && idOf(listing.owner) === String(user._id);

// Approved member of an active neighborhood. Needed to post, edit or reactivate.
export async function canPostIn(userId, neighborhoodId) {
  if (!isValidObjectId(neighborhoodId)) return false;
  if (!(await Neighborhood.exists({ _id: neighborhoodId, status: 'active' }))) return false;
  return Boolean(await NeighborhoodMembership.exists({
    user: userId, neighborhood: neighborhoodId, status: 'approved'
  }));
}

// Main admin: everywhere. Local admin: only their own neighborhoods.
export async function canModerate(user, neighborhoodId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Boolean(await NeighborhoodMembership.exists({
    user: user._id, neighborhood: neighborhoodId,
    status: 'approved', membershipRole: 'local_admin'
  }));
}

// A listing is public only while its owner is active and still an approved
// member of that neighborhood (needs MongoDB 5.0 or newer)
export const publicOwnerStages = () => [
  {
    $lookup: {
      from: NeighborhoodMembership.collection.name,
      localField: 'owner',
      foreignField: 'user',
      let: { hood: '$neighborhood' },
      pipeline: [{ $match: { status: 'approved', $expr: { $eq: ['$neighborhood', '$$hood'] } } }],
      as: 'membership'
    }
  },
  {
    $lookup: {
      from: mongoose.model('User').collection.name,
      localField: 'owner',
      foreignField: '_id',
      pipeline: [{ $match: { isActive: true } }, { $project: { _id: 1 } }],
      as: 'activeOwner'
    }
  },
  {
    $lookup: {
      from: Neighborhood.collection.name,
      localField: 'neighborhood',
      foreignField: '_id',
      pipeline: [{ $match: { status: 'active' } }, { $project: { _id: 1 } }],
      as: 'activeHood'
    }
  },
  { $match: { membership: { $ne: [] }, activeOwner: { $ne: [] }, activeHood: { $ne: [] } } }
];