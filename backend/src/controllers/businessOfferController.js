
import { Business, Offer, Review } from '../models/index.js';
import { MerchantNotification } from '../models/AuthModels.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickBusinessFields(body = {}) {
  const allowed = [
    'name', 'slug', 'description', 'category', 'subCategory',
    'address', 'area', 'city', 'location', 'phone', 'email',
    'website', 'openingHours', 'amenities', 'images', 'logo',
    'verificationStatus', 'isActive'
  ];

  const clean = {};

  for (const key of allowed) {
    if (body[key] !== undefined) clean[key] = body[key];
  }

  return clean;
}

function pickOfferFields(body = {}) {
  const allowed = [
    'title',
    'description',
    'business',
    'offerType',
    'discountValue',
    'originalPrice',
    'discountedPrice',
    'couponCode',
    'applicableProducts',
    'termsAndConditions',
    'validFrom',
    'validUntil',
    'image',
    'isFeatured',
    'status'
  ];

  const clean = {};

  for (const key of allowed) {
    if (body[key] !== undefined) clean[key] = body[key];
  }

  return clean;
}

// Merchant cannot control business, status, approval or admin fields.
function pickMerchantOfferFields(body = {}) {
  const allowed = [
    'title',
    'description',
    'offerType',
    'discountValue',
    'originalPrice',
    'discountedPrice',
    'couponCode',
    'applicableProducts',
    'termsAndConditions',
    'validFrom',
    'validUntil',
    'image'
  ];

  const clean = {};

  for (const key of allowed) {
    if (body[key] !== undefined) clean[key] = body[key];
  }

  return clean;
}

function validateOfferData(data, partial = false) {
  const required = [
    'title',
    'description',
    'offerType',
    'termsAndConditions',
    'validFrom',
    'validUntil'
  ];

  if (!partial) {
    for (const field of required) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        String(data[field]).trim() === ''
      ) {
        return `${field} is required.`;
      }
    }
  }

  if (data.title !== undefined) {
    if (!String(data.title).trim()) {
      return 'Offer title is required.';
    }

    if (String(data.title).trim().length > 160) {
      return 'Offer title cannot exceed 160 characters.';
    }
  }

  if (data.description !== undefined) {
    if (!String(data.description).trim()) {
      return 'Offer description is required.';
    }

    if (String(data.description).trim().length > 3000) {
      return 'Offer description cannot exceed 3000 characters.';
    }
  }

  if (
    data.termsAndConditions !== undefined &&
    String(data.termsAndConditions).trim().length > 2000
  ) {
    return 'Terms and conditions cannot exceed 2000 characters.';
  }

  const allowedTypes = [
    'percentage',
    'flat',
    'buy_one_get_one',
    'combo',
    'festival',
    'limited_time'
  ];

  if (
    data.offerType !== undefined &&
    !allowedTypes.includes(data.offerType)
  ) {
    return 'Invalid offer type.';
  }

  if (
    data.originalPrice !== undefined &&
    data.originalPrice !== null &&
    (!Number.isFinite(Number(data.originalPrice)) ||
      Number(data.originalPrice) < 0)
  ) {
    return 'Original price must be a valid non-negative number.';
  }

  if (
    data.discountedPrice !== undefined &&
    data.discountedPrice !== null &&
    (!Number.isFinite(Number(data.discountedPrice)) ||
      Number(data.discountedPrice) < 0)
  ) {
    return 'Discounted price must be a valid non-negative number.';
  }

  if (
    data.originalPrice != null &&
    data.discountedPrice != null &&
    Number(data.discountedPrice) > Number(data.originalPrice)
  ) {
    return 'Discounted price cannot be greater than original price.';
  }

  if (
    data.couponCode !== undefined &&
    data.couponCode !== null &&
    String(data.couponCode).length > 50
  ) {
    return 'Coupon code cannot exceed 50 characters.';
  }

  if (
    data.validFrom !== undefined &&
    Number.isNaN(new Date(data.validFrom).getTime())
  ) {
    return 'Invalid offer start date.';
  }

  if (
    data.validUntil !== undefined &&
    Number.isNaN(new Date(data.validUntil).getTime())
  ) {
    return 'Invalid offer expiry date.';
  }

  if (data.validFrom !== undefined && data.validUntil !== undefined) {
    if (new Date(data.validUntil) <= new Date(data.validFrom)) {
      return 'Offer expiry date must be after the start date.';
    }
  }

  return null;
}

async function notifyMerchant({
  recipient,
  title,
  message,
  relatedId
}) {
  if (!recipient) return;

  await MerchantNotification.create({
    recipient,
    type: 'offer',
    title,
    message,
    relatedId
  });
}

// --------------------------------------------------
// PUBLIC BUSINESS CONTROLLERS
// --------------------------------------------------

export async function getBusinesses(req, res, next) {
  try {
    const { search, category, area, sort = 'newest' } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

    const filter = {
      isActive: true,
      verificationStatus: 'verified',
      archivedAt: null
    };

    if (category && category !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
    }

    if (area && area !== 'All Narayanganj') {
      filter.area = new RegExp(`^${escapeRegex(area)}$`, 'i');
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');

      filter.$or = [
        { name: regex },
        { description: regex },
        { category: regex },
        { area: regex }
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      'name-asc': { name: 1 },
      'name-desc': { name: -1 }
    };

    const [items, total] = await Promise.all([
      Business.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Business.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getBusinessByIdOrSlug(req, res, next) {
  try {
    const { id } = req.params;

    const query = isValidObjectId(id)
      ? { _id: id }
      : { slug: id.toLowerCase() };

    const business = await Business.findOne({
      ...query,
      isActive: true,
      verificationStatus: 'verified',
      archivedAt: null
    }).lean();

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Verified business not found.'
      });
    }

    res.json({ success: true, data: business });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// ADMIN BUSINESS CONTROLLERS
// --------------------------------------------------

export async function createBusiness(req, res, next) {
  try {
    const cleanData = pickBusinessFields(req.body);

    const created = await Business.create({
      ...cleanData,
      owner: null
    });

    res.status(201).json({
      success: true,
      data: created
    });
  } catch (err) {
    next(err);
  }
}

export async function updateBusiness(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const updated = await Business.findByIdAndUpdate(
      id,
      pickBusinessFields(req.body),
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Business not found.'
      });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteBusiness(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const archived = await Business.findByIdAndUpdate(
      id,
      { $set: { isActive: false, archivedAt: new Date() } },
      { new: true }
    );

    if (!archived) {
      return res.status(404).json({
        success: false,
        message: 'Business not found.'
      });
    }

    res.json({
      success: true,
      message: 'Business archived successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// PUBLIC OFFER CONTROLLERS
// --------------------------------------------------

export async function getOffers(req, res, next) {
  try {
    const { offerType, search, businessId } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const now = new Date();

    const verifiedBusinesses = await Business.find({
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    }).select('_id').lean();

    const verifiedIds = verifiedBusinesses.map((item) => item._id);

    const filter = {
      business: { $in: verifiedIds },
      status: 'active',
      approvalStatus: 'approved',
      validFrom: { $lte: now },
      validUntil: { $gte: now }
    };

    if (offerType && offerType !== 'all') {
      filter.offerType = offerType;
    }

    if (businessId) {
      if (!isValidObjectId(businessId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid business ID.'
        });
      }

      filter.business = {
        $in: verifiedIds,
        $eq: businessId
      };
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');

      filter.$or = [
        { title: regex },
        { description: regex },
        { couponCode: regex }
      ];
    }

    const [offers, total] = await Promise.all([
      Offer.find(filter)
        .populate(
          'business',
          'name slug area category address logo verificationStatus'
        )
        .sort({ isFeatured: -1, validUntil: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Offer.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: offers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getOfferById(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    const now = new Date();

    const offer = await Offer.findOne({
      _id: id,
      status: 'active',
      approvalStatus: 'approved',
      validFrom: { $lte: now },
      validUntil: { $gte: now }
    })
      .populate({
        path: 'business',
        match: {
          verificationStatus: 'verified',
          isActive: true,
          archivedAt: null
        },
        select: 'name slug area category address logo phone verificationStatus'
      })
      .lean();

    if (!offer || !offer.business) {
      return res.status(404).json({
        success: false,
        message: 'Active offer not found.'
      });
    }

    res.json({ success: true, data: offer });
  } catch (err) {
    next(err);
  }
}

export async function getOffersByBusiness(req, res, next) {
  try {
    const { businessId } = req.params;

    if (!isValidObjectId(businessId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const businessExists = await Business.exists({
      _id: businessId,
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    });

    if (!businessExists) {
      return res.status(404).json({
        success: false,
        message: 'Verified business not found.'
      });
    }

    const now = new Date();

    const offers = await Offer.find({
      business: businessId,
      status: 'active',
      approvalStatus: 'approved',
      validFrom: { $lte: now },
      validUntil: { $gte: now }
    })
      .populate('business', 'name slug area category')
      .sort({ validUntil: 1 })
      .lean();

    res.json({ success: true, data: offers });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// MERCHANT OFFER CONTROLLERS
// --------------------------------------------------

export async function getMerchantOffers(req, res, next) {
  try {
    const businesses = await Business.find({
      owner: req.user._id,
      archivedAt: null
    }).select('_id name').lean();

    const businessIds = businesses.map((business) => business._id);

    const offers = await Offer.find({
      business: { $in: businessIds }
    })
      .populate('business', 'name slug area verificationStatus isActive')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: offers
    });
  } catch (err) {
    next(err);
  }
}

export async function createMerchantOffer(req, res, next) {
  try {
    const cleanData = pickMerchantOfferFields(req.body);
    const validationError = validateOfferData(cleanData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    if (!isValidObjectId(req.body.business)) {
      return res.status(400).json({
        success: false,
        message: 'A valid business ID is required.'
      });
    }

    const business = await Business.findOne({
      _id: req.body.business,
      owner: req.user._id,
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    });

    if (!business) {
      return res.status(403).json({
        success: false,
        message: 'You can only create offers for your own verified, active business.'
      });
    }

    const created = await Offer.create({
      ...cleanData,
      business: business._id,
      createdBy: req.user._id,
      status: 'active',
      approvalStatus: 'pending',
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      isFeatured: false
    });

    res.status(201).json({
      success: true,
      message: 'Offer submitted successfully. It is waiting for admin approval.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMerchantOffer(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    const offer = await Offer.findById(id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.'
      });
    }

    const business = await Business.findOne({
      _id: offer.business,
      owner: req.user._id,
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    });

    if (!business) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to update this offer.'
      });
    }

    const cleanData = pickMerchantOfferFields(req.body);
    const mergedData = {
      ...offer.toObject(),
      ...cleanData
    };

    const validationError = validateOfferData(mergedData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    Object.assign(offer, cleanData);

    offer.approvalStatus = 'pending';
    offer.reviewedBy = null;
    offer.reviewedAt = null;
    offer.rejectionReason = null;
    offer.isFeatured = false;

    await offer.save();

    res.json({
      success: true,
      message: 'Offer updated and submitted for admin review.',
      data: offer
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteMerchantOffer(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    const offer = await Offer.findById(id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.'
      });
    }

    const business = await Business.findOne({
      _id: offer.business,
      owner: req.user._id
    });

    if (!business) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this offer.'
      });
    }

    await Offer.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Offer deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// ADMIN OFFER CONTROLLERS
// --------------------------------------------------

export async function getAdminOffers(req, res, next) {
  try {
    const allowedStatuses = ['pending', 'approved', 'rejected', 'all'];

    const status = allowedStatuses.includes(req.query.status)
      ? req.query.status
      : 'pending';

    const filter = {};

    if (status !== 'all') {
      filter.approvalStatus = status;
    }

    const offers = await Offer.find(filter)
      .populate('business', 'name slug area category owner verificationStatus isActive')
      .populate('createdBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({
      success: true,
      data: offers
    });
  } catch (err) {
    next(err);
  }
}

export async function reviewAdminOffer(req, res, next) {
  try {
    const { id } = req.params;
    const { decision, reason } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be approved or rejected.'
      });
    }

    if (
      decision === 'rejected' &&
      !String(reason || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required.'
      });
    }

    const offer = await Offer.findById(id).populate('business');

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.'
      });
    }

    if (!offer.business) {
      return res.status(400).json({
        success: false,
        message: 'The offer business no longer exists.'
      });
    }

    if (
      decision === 'approved' &&
      (
        offer.business.verificationStatus !== 'verified' ||
        !offer.business.isActive ||
        offer.business.archivedAt
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only offers belonging to verified, active businesses can be approved.'
      });
    }

    offer.approvalStatus = decision;
    offer.reviewedBy = req.user._id;
    offer.reviewedAt = new Date();
    offer.rejectionReason =
      decision === 'rejected'
        ? String(reason).trim().slice(0, 500)
        : null;

    await offer.save();

    const businessOwner = offer.business.owner;

    if (businessOwner) {
      const notificationMessage =
        decision === 'approved'
          ? `Your offer "${offer.title}" has been approved and can appear in public Deals when its validity period begins.`
          : `Your offer "${offer.title}" was rejected. Reason: ${offer.rejectionReason}`;

      try {
        await notifyMerchant({
          recipient: businessOwner,
          title: decision === 'approved'
            ? 'Offer Approved'
            : 'Offer Rejected',
          message: notificationMessage,
          relatedId: offer._id
        });
      } catch (notificationError) {
        console.error('Offer notification failed:', notificationError);
      }
    }

    res.json({
      success: true,
      message: `Offer ${decision} successfully.`,
      data: offer
    });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// LEGACY ADMIN OFFER CONTROLLERS
// --------------------------------------------------

export async function createOffer(req, res, next) {
  try {
    const cleanData = pickOfferFields(req.body);
    const validationError = validateOfferData(cleanData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    if (!isValidObjectId(cleanData.business)) {
      return res.status(400).json({
        success: false,
        message: 'A valid business ID is required.'
      });
    }

    const businessExists = await Business.exists({
      _id: cleanData.business,
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    });

    if (!businessExists) {
      return res.status(400).json({
        success: false,
        message: 'Offers can only be created for verified, active businesses.'
      });
    }

    const created = await Offer.create({
      ...cleanData,
      createdBy: req.user?._id || null,
      approvalStatus: 'approved',
      reviewedBy: req.user?._id || null,
      reviewedAt: new Date(),
      rejectionReason: null
    });

    res.status(201).json({
      success: true,
      data: created
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOffer(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    const offer = await Offer.findById(id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.'
      });
    }

    const cleanData = pickOfferFields(req.body);

    const mergedData = {
      ...offer.toObject(),
      ...cleanData
    };

    const validationError = validateOfferData(mergedData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const targetBusinessId = cleanData.business || offer.business;

    if (!isValidObjectId(targetBusinessId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const businessExists = await Business.exists({
      _id: targetBusinessId,
      verificationStatus: 'verified',
      isActive: true,
      archivedAt: null
    });

    if (!businessExists) {
      return res.status(400).json({
        success: false,
        message: 'Offer business must be verified and active.'
      });
    }

    Object.assign(offer, cleanData);

    offer.approvalStatus = 'approved';
    offer.reviewedBy = req.user._id;
    offer.reviewedAt = new Date();
    offer.rejectionReason = null;

    await offer.save();

    res.json({
      success: true,
      message: 'Offer updated successfully.',
      data: offer
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteOffer(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer ID.'
      });
    }

    const deleted = await Offer.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.'
      });
    }

    res.json({
      success: true,
      message: 'Offer deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// --------------------------------------------------
// REVIEW CONTROLLERS
// --------------------------------------------------

export async function getReviewsByBusiness(req, res, next) {
  try {
    const { businessId } = req.params;

    if (!isValidObjectId(businessId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const businessExists = await Business.exists({
      _id: businessId,
      verificationStatus: 'verified',
      isActive: true
    });

    if (!businessExists) {
      return res.status(404).json({
        success: false,
        message: 'Verified business not found.'
      });
    }

    const reviews = await Review.find({
      business: businessId,
      status: 'approved'
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const { business, rating, comment } = req.body;

    if (!isValidObjectId(business)) {
      return res.status(400).json({
        success: false,
        message: 'A valid business ID is required.'
      });
    }

    const bizExists = await Business.exists({
      _id: business,
      verificationStatus: 'verified',
      isActive: true
    });

    if (!bizExists) {
      return res.status(404).json({
        success: false,
        message: 'Verified business not found.'
      });
    }

    const review = await Review.create({
      business,
      user: req.user?._id || null,
      reviewerName: req.user?.name || 'Shohor Toly User',
      rating,
      comment,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Review submitted for moderation.',
      data: review
    });
  } catch (err) {
    next(err);
  }
}
