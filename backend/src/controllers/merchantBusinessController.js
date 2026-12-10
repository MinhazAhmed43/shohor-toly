
import mongoose from 'mongoose';
import { Business } from '../models/BusinessModels.js';
import { MerchantNotification } from '../models/AuthModels.js';

const allowedFields = [
  'name',
  'description',
  'category',
  'subCategory',
  'address',
  'area',
  'city',
  'location',
  'phone',
  'email',
  'website',
  'openingHours',
  'amenities',
  'images',
  'logo'
];

function cleanInput(body = {}) {
  const data = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }

  if (data.name) data.name = String(data.name).trim();
  if (data.description) data.description = String(data.description).trim();
  if (data.email) data.email = String(data.email).trim().toLowerCase();

  return data;
}

function validateBusiness(data, partial = false) {
  const required = ['name', 'description', 'category', 'address', 'area'];

  for (const field of required) {
    if (
      !partial &&
      (!data[field] ||
        typeof data[field] !== 'string' ||
        !data[field].trim())
    ) {
      return `${field} is required.`;
    }
  }

  if (data.name && data.name.length > 140) {
    return 'Business name cannot exceed 140 characters.';
  }

  if (data.description && data.description.length > 3000) {
    return 'Description cannot exceed 3000 characters.';
  }

  if (data.location) {
    const { latitude, longitude } = data.location;

    if (
      (latitude != null &&
        (!Number.isFinite(Number(latitude)) ||
          Number(latitude) < -90 ||
          Number(latitude) > 90)) ||
      (longitude != null &&
        (!Number.isFinite(Number(longitude)) ||
          Number(longitude) < -180 ||
          Number(longitude) > 180))
    ) {
      return 'Please provide valid map coordinates.';
    }
  }

  return null;
}

function makeSlug(name) {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 90);

  return `${base || 'business'}-${new mongoose.Types.ObjectId()
    .toString()
    .slice(-6)}`;
}

// MERCHANT: Get own businesses
export async function getMerchantBusinesses(req, res, next) {
  try {
    const businesses = await Business.find({
      owner: req.user._id,
      archivedAt: null
    })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: businesses
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Create business
export async function createMerchantBusiness(req, res, next) {
  try {
    const data = cleanInput(req.body);
    const validationError = validateBusiness(data);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const business = await Business.create({
      ...data,
      slug: makeSlug(data.name),
      owner: req.user._id,
      verificationStatus: 'pending',
      isActive: true,
      rating: null,
      reviewCount: 0,
      archivedAt: null
    });

    res.status(201).json({
      success: true,
      message: 'Business submitted for admin review.',
      data: business
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Update own business
export async function updateMerchantBusiness(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const business = await Business.findOne({
      _id: req.params.id,
      owner: req.user._id,
      isActive: true
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found in your account.'
      });
    }

    const data = cleanInput(req.body);
    const validationError = validateBusiness(data, true);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    Object.assign(business, data);

    // Merchant cannot verify their own business.
    business.verificationStatus = 'pending';
    business.rejectionReason = null;
    business.reviewedBy = null;
    business.reviewedAt = null;

    await business.save();

    res.json({
      success: true,
      message: 'Business updated and submitted for review.',
      data: business
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Archive own business
export async function archiveMerchantBusiness(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const business = await Business.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user._id,
        isActive: true
      },
      {
        $set: {
          isActive: false,
          archivedAt: new Date()
        }
      },
      { new: true }
    );

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found in your account.'
      });
    }

    res.json({
      success: true,
      message: 'Business removed from your active listings.'
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Dashboard statistics
export async function getMerchantDashboard(req, res, next) {
  try {
    const owner = req.user._id;

    const [total, pending, verified, rejected, suspended] =
      await Promise.all([
        Business.countDocuments({ owner, archivedAt: null }),
        Business.countDocuments({
          owner,
          archivedAt: null,
          verificationStatus: 'pending'
        }),
        Business.countDocuments({
          owner,
          archivedAt: null,
          verificationStatus: 'verified'
        }),
        Business.countDocuments({
          owner,
          archivedAt: null,
          verificationStatus: 'rejected'
        }),
        Business.countDocuments({
          owner,
          archivedAt: null,
          verificationStatus: 'suspended'
        })
      ]);

    res.json({
      success: true,
      data: {
        totalBusinesses: total,
        pendingBusinesses: pending,
        verifiedBusinesses: verified,
        rejectedBusinesses: rejected,
        suspendedBusinesses: suspended
      }
    });
  } catch (error) {
    next(error);
  }
}

// ADMIN: List business submissions
export async function listAdminBusinesses(req, res, next) {
  try {
    const allowedStatuses = [
      'pending',
      'verified',
      'rejected',
      'suspended',
      'all'
    ];

    const status = allowedStatuses.includes(req.query.status)
      ? req.query.status
      : 'pending';

    const filter = {
      owner: { $ne: null },
      archivedAt: null
    };

    if (status !== 'all') {
      filter.verificationStatus = status;
    }

    const businesses = await Business.find(filter)
      .populate('owner', 'name email phone')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({
      success: true,
      data: businesses
    });
  } catch (error) {
    next(error);
  }
}

// ADMIN: Verify, reject, suspend or restore
export async function reviewAdminBusiness(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID.'
      });
    }

    const { decision, reason } = req.body || {};

    const allowedDecisions = [
      'verified',
      'rejected',
      'suspended',
      'restore'
    ];

    if (!allowedDecisions.includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business review decision.'
      });
    }

    if (
      ['rejected', 'suspended'].includes(decision) &&
      !String(reason || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'A reason is required for this decision.'
      });
    }

    const business = await Business.findOne({
      _id: req.params.id,
      owner: { $ne: null },
      archivedAt: null
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found.'
      });
    }

    if (
      decision === 'restore' &&
      business.verificationStatus !== 'suspended'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only suspended businesses can be restored.'
      });
    }

    if (decision === 'verified') {
      business.verificationStatus = 'verified';
      business.isActive = true;
      business.rejectionReason = null;
      business.suspendedAt = null;
    } else if (decision === 'rejected') {
      business.verificationStatus = 'rejected';
      business.rejectionReason = String(reason).trim().slice(0, 500);
      business.isActive = true;
    } else if (decision === 'suspended') {
      business.verificationStatus = 'suspended';
      business.rejectionReason = String(reason || 'Suspended by administrator')
        .trim()
        .slice(0, 500);
      business.suspendedAt = new Date();
      business.isActive = false;
    } else {
      business.verificationStatus = 'verified';
      business.rejectionReason = null;
      business.suspendedAt = null;
      business.isActive = true;
    }

    business.reviewedBy = req.user._id;
    business.reviewedAt = new Date();

    await business.save();

    if (business.owner) {
      const message =
        decision === 'verified'
          ? `${business.name} has been verified.`
          : decision === 'rejected'
            ? `${business.name} was rejected. Reason: ${business.rejectionReason}`
            : decision === 'suspended'
              ? `${business.name} has been suspended.`
              : `${business.name} has been restored.`;

      await MerchantNotification.create({
        recipient: business.owner,
        type: 'business',
        title: `Business ${decision}`,
        message,
        relatedId: business._id
      });
    }

    res.json({
      success: true,
      message: `Business ${decision} successfully.`,
      data: business
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Get notifications
export async function getMerchantNotifications(req, res, next) {
  try {
    const notifications = await MerchantNotification.find({
      recipient: req.user._id
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({
      success: true,
      data: notifications
    });
  } catch (error) {
    next(error);
  }
}

// MERCHANT: Mark notification as read
export async function markMerchantNotificationRead(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID.'
      });
    }

    const notification = await MerchantNotification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipient: req.user._id
      },
      {
        $set: { readAt: new Date() }
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found.'
      });
    }

    res.json({
      success: true,
      data: notification
    });
  } catch (error) {
    next(error);
  }
}
