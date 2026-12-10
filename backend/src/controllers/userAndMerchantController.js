import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/CoreModels.js';
import { RefreshTokenSession, MerchantApplication } from '../models/AuthModels.js';
import {
  validateProfileUpdateInput,
  validatePasswordStrength,
  validateMerchantApplicationInput
} from '../validators/authValidators.js';
import { formatSafeUser } from './authController.js';
import { clearRefreshTokenCookie } from '../utils/tokenUtils.js';

export async function getMyProfile(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: formatSafeUser(req.user)
    }
  });
}

export async function updateMyProfile(req, res, next) {
  try {
    const forbiddenFields = ['role', 'isActive', 'emailVerified', 'email', 'passwordHash'];
    const attemptedForbidden = forbiddenFields.filter((f) => req.body[f] !== undefined);
    if (attemptedForbidden.length > 0) {
      return res.status(403).json({
        success: false,
        message: `You are not permitted to modify: ${attemptedForbidden.join(', ')}.`
      });
    }

    const { isValid, errors, updates } = validateProfileUpdateInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: formatSafeUser(updatedUser)
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function changeMyPassword(req, res, next) {
  try {
    const currentPassword = req.body.currentPassword || '';
    const newPassword = req.body.newPassword || '';
    const confirmPassword = req.body.confirmPassword || '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.'
      });
    }

    const pwdError = validatePasswordStrength(newPassword);
    if (pwdError) {
      return res.status(400).json({
        success: false,
        message: pwdError
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.'
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.'
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    await RefreshTokenSession.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'Password changed by user' } }
    );
    clearRefreshTokenCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please log in again with your new password.'
    });
  } catch (err) {
    next(err);
  }
}

export async function submitMerchantApplication(req, res, next) {
  try {
    if (req.user.role === 'merchant') {
      return res.status(400).json({
        success: false,
        message: 'Your account already has merchant privileges.'
      });
    }

    const existingPending = await MerchantApplication.findOne({
      applicant: req.user._id,
      status: 'pending'
    });

    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending merchant application under review.'
      });
    }

    const { isValid, errors, sanitized } = validateMerchantApplicationInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors
      });
    }

    const application = await MerchantApplication.create({
      applicant: req.user._id,
      ...sanitized,
      status: 'pending'
    });

    return res.status(201).json({
      success: true,
      message:
        'Merchant application submitted! A Super Admin will review your request before merchant access is granted.',
      data: application
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyMerchantApplications(req, res, next) {
  try {
    const applications = await MerchantApplication.find({ applicant: req.user._id }).sort({
      createdAt: -1
    });

    return res.status(200).json({
      success: true,
      data: applications
    });
  } catch (err) {
    next(err);
  }
}

export async function listMerchantApplicationsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const applications = await MerchantApplication.find(filter)
      .populate('applicant', 'name email phone role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: applications
    });
  } catch (err) {
    next(err);
  }
}

export async function reviewMerchantApplicationAdmin(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const { decision, rejectionReason } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be either "approved" or "rejected".'
      });
    }

    const application = await MerchantApplication.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Application has already been ${application.status}.`
      });
    }

    application.status = decision;
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    application.rejectionReason = decision === 'rejected' ? rejectionReason || 'Not specified' : null;
    await application.save();

    if (decision === 'approved') {
      await User.findByIdAndUpdate(application.applicant, { $set: { role: 'merchant' } });
    }

    return res.status(200).json({
      success: true,
      message: `Application ${decision} successfully.`,
      data: application
    });
  } catch (err) {
    next(err);
  }
}