import { MarketplaceListing } from '../models/MarketplaceModels.js';
import { User } from '../models/CoreModels.js';
import { publicOwnerStages } from '../services/marketplaceAccess.js';
import { handle, fail } from './neighborhoodController.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

// Only these leave the server: no phone, email, address or account data
const PERSON = 'name profileImage';

export const sellerProfile = handle(async (req, res) => {
  const { userId } = req.params;
  if (!isValidObjectId(userId)) return fail(res, 404, 'Seller not found.');
  const seller = await User.findOne({ _id: userId, isActive: true }).select(PERSON).lean();
  if (!seller) return fail(res, 404, 'Seller not found.');

  const found = await MarketplaceListing.aggregate([
    { $match: { owner: seller._id, status: { $in: ['active', 'sold'] } } },
    ...publicOwnerStages(),
    { $sort: { createdAt: -1 } },
    { $limit: 60 },
    { $project: { _id: 1 } }
  ]);
  // People without public listings have no public seller page
  if (!found.length) return fail(res, 404, 'Seller not found.');

  const listings = await MarketplaceListing.find({ _id: { $in: found.map((f) => f._id) } })
    .select('type title category price condition rentPeriod images status isAvailable neighborhood createdAt')
    .populate('neighborhood', 'name slug')
    .sort({ createdAt: -1 })
    .lean();
  const active = listings.filter((l) => l.status === 'active');

  res.json({
    success: true,
    data: {
      seller,
      listings: active.filter((l) => l.type !== 'service'),
      services: active.filter((l) => l.type === 'service' && l.isAvailable),
      history: listings.filter((l) => l.status === 'sold')
    }
  });
});