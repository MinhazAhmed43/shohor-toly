import bcrypt from 'bcryptjs';
import { User } from '../models/CoreModels.js';
import { RefreshTokenSession } from '../models/AuthModels.js';
import {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRandomToken,
  hashToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie
} from '../utils/tokenUtils.js';
import { sendTransactionalEmail } from '../utils/emailService.js';
import {
  validateRegistrationInput,
  validatePasswordStrength,
  EMAIL_REGEX
} from '../validators/authValidators.js';

const BCRYPT_ROUNDS = 12;

function getRefreshExpiryDate() {
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) || 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export function formatSafeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    profileImage: user.profileImage || null,
    role: user.role,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt
  };
}

async function createRefreshSession(user, req, familyId = null) {
  const rawRefreshToken = generateRandomToken(48);
  const tokenHash = hashToken(rawRefreshToken);
  const sessionFamily = familyId || generateRandomToken(16);

  await RefreshTokenSession.create({
    user: user._id,
    tokenHash,
    familyId: sessionFamily,
    expiresAt: getRefreshExpiryDate(),
    userAgent: req.headers['user-agent'] || 'Unknown Device',
    ipAddress: req.ip || null
  });

  return rawRefreshToken;
}

export async function register(req, res, next) {
  try {
    const { isValid, errors, sanitized } = validateRegistrationInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors
      });
    }

    const existingUser = await User.findOne({ email: sanitized.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(sanitized.password, BCRYPT_ROUNDS);
    const rawVerifyToken = generateRandomToken(32);
    const emailVerificationTokenHash = hashToken(rawVerifyToken);
    const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await User.create({
      name: sanitized.name,
      email: sanitized.email,
      phone: sanitized.phone,
      passwordHash,
      role: 'user',
      isActive: true,
      emailVerified: false,
      emailVerificationTokenHash,
      emailVerificationExpires
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email?token=${rawVerifyToken}`;

    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your Shohor Toly email address',
      text: `Welcome to Shohor Toly, ${user.name}! Verify your email here: ${verifyUrl}`,
      html: `<p>Welcome to <strong>Shohor Toly</strong>, ${user.name}!</p><p>Click the link below to verify your email address (valid for 24 hours):</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`
    });

    const responsePayload = {
      success: true,
      message: emailResult.sent
        ? 'Registration successful! Please check your email to verify your account.'
        : 'Registration successful! Email provider is not configured in this environment.',
      data: {
        user: formatSafeUser(user),
        emailDelivery: {
          sent: emailResult.sent,
          providerConfigured: emailResult.providerConfigured,
          ...(emailResult.reason ? { note: emailResult.reason } : {})
        }
      }
    };

    if (process.env.NODE_ENV === 'development' && !emailResult.sent) {
      responsePayload.data.devVerificationUrl = verifyUrl;
    }

    return res.status(201).json(responsePayload);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive or suspended. Please contact support.'
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = generateAccessToken(user);
    const rawRefreshToken = await createRefreshSession(user, req);
    setRefreshTokenCookie(res, rawRefreshToken);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        accessToken,
        user: formatSafeUser(user)
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshSession(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!rawToken) {
      return res.status(401).json({
        success: false,
        message: 'No active session found.'
      });
    }

    const tokenHash = hashToken(rawToken);
    const existingSession = await RefreshTokenSession.findOne({ tokenHash });

    if (!existingSession) {
      clearRefreshTokenCookie(res);
      return res.status(401).json({
        success: false,
        message: 'Invalid session. Please log in again.'
      });
    }

    if (existingSession.revokedAt) {
      await RefreshTokenSession.updateMany(
        { familyId: existingSession.familyId, revokedAt: null },
        { $set: { revokedAt: new Date(), revokedReason: 'Refresh token reuse detected' } }
      );
      clearRefreshTokenCookie(res);
      return res.status(401).json({
        success: false,
        message: 'Session security alert: token reuse detected. Please log in again.'
      });
    }

    if (existingSession.expiresAt <= new Date()) {
      existingSession.revokedAt = new Date();
      existingSession.revokedReason = 'Session expired';
      await existingSession.save();
      clearRefreshTokenCookie(res);
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.'
      });
    }

    const user = await User.findById(existingSession.user);
    if (!user || !user.isActive) {
      existingSession.revokedAt = new Date();
      existingSession.revokedReason = 'User inactive or missing';
      await existingSession.save();
      clearRefreshTokenCookie(res);
      return res.status(403).json({
        success: false,
        message: 'Account unavailable. Please contact support.'
      });
    }

    const newRawRefreshToken = generateRandomToken(48);
    const newTokenHash = hashToken(newRawRefreshToken);

    existingSession.revokedAt = new Date();
    existingSession.revokedReason = 'Rotated';
    existingSession.replacedByTokenHash = newTokenHash;
    await existingSession.save();

    await RefreshTokenSession.create({
      user: user._id,
      tokenHash: newTokenHash,
      familyId: existingSession.familyId,
      expiresAt: getRefreshExpiryDate(),
      userAgent: req.headers['user-agent'] || 'Unknown Device',
      ipAddress: req.ip || null
    });

    const accessToken = generateAccessToken(user);
    setRefreshTokenCookie(res, newRawRefreshToken);

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        user: formatSafeUser(user)
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (rawToken) {
      const tokenHash = hashToken(rawToken);
      await RefreshTokenSession.findOneAndUpdate(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date(), revokedReason: 'User logout' } }
      );
    }

    clearRefreshTokenCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutAll(req, res, next) {
  try {
    await RefreshTokenSession.updateMany(
      { user: req.user._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'Logout all devices' } }
    );

    clearRefreshTokenCookie(res);
    return res.status(200).json({
      success: true,
      message: 'All active sessions have been revoked.'
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: formatSafeUser(req.user)
    }
  });
}

export async function verifyEmail(req, res, next) {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token is required.'
      });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() }
    }).select('+emailVerificationTokenHash +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification link.'
      });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      data: { user: formatSafeUser(user) }
    });
  } catch (err) {
    next(err);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Your email address is already verified.'
      });
    }

    const rawVerifyToken = generateRandomToken(32);
    user.emailVerificationTokenHash = hashToken(rawVerifyToken);
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email?token=${rawVerifyToken}`;

    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your Shohor Toly email address',
      text: `Verify your email address here: ${verifyUrl}`,
      html: `<p>Click the link below to verify your Shohor Toly email address:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`
    });

    const payload = {
      success: true,
      message: emailResult.sent
        ? 'Verification email sent!'
        : 'SMTP is not configured. Use the development verification link below.',
      data: {
        emailDelivery: {
          sent: emailResult.sent,
          providerConfigured: emailResult.providerConfigured,
          ...(emailResult.reason ? { note: emailResult.reason } : {})
        }
      }
    };

    if (process.env.NODE_ENV === 'development' && !emailResult.sent) {
      payload.data.devVerificationUrl = verifyUrl;
    }

    return res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const genericMessage =
      'If an account exists with that email address, password reset instructions have been prepared.';

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      return res.status(200).json({
        success: true,
        message: genericMessage
      });
    }

    const rawResetToken = generateRandomToken(32);
    user.passwordResetTokenHash = hashToken(rawResetToken);
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${rawResetToken}`;

    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: 'Shohor Toly — Password Reset Request',
      text: `Reset your password (valid for 30 minutes): ${resetUrl}`,
      html: `<p>We received a password reset request for your Shohor Toly account.</p><p>Click below to set a new password (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
    });

    const responsePayload = {
      success: true,
      message: genericMessage,
      data: {
        emailDelivery: {
          sent: emailResult.sent,
          providerConfigured: emailResult.providerConfigured,
          ...(emailResult.reason ? { note: emailResult.reason } : {})
        }
      }
    };

    if (process.env.NODE_ENV === 'development' && !emailResult.sent) {
      responsePayload.data.devResetUrl = resetUrl;
    }

    return res.status(200).json(responsePayload);
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const newPassword = req.body.newPassword || '';
    const confirmPassword = req.body.confirmPassword || '';

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.'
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
        message: 'Passwords do not match.'
      });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() }
    }).select('+passwordResetTokenHash +passwordResetExpires +passwordHash');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset link is invalid or has expired.'
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    user.passwordResetTokenHash = null;
    user.passwordResetExpires = null;
    await user.save();

    await RefreshTokenSession.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'Password reset' } }
    );
    clearRefreshTokenCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in with your new password.'
    });
  } catch (err) {
    next(err);
  }
}