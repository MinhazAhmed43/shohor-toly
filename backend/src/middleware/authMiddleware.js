import rateLimit from 'express-rate-limit';
import { User } from '../models/CoreModels.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

export async function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.'
      });
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended or deactivated. Contact support.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
      message: isExpired
        ? 'Access token expired. Please refresh your session.'
        : 'Invalid or expired session. Please log in again.'
    });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`
      });
    }

    next();
  };
}

export function requireVerifiedEmail(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }

  if (!req.user.emailVerified) {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Please verify your email address before performing this action.'
    });
  }

  next();
}

export function verifyCookieOrigin(req, res, next) {
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
  const origin = req.headers.origin;
  const requestedWith = req.headers['x-requested-with'];

  if (origin && origin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: 'Cross-site request blocked by CSRF protection.'
    });
  }

  if (!origin && requestedWith !== 'XMLHttpRequest' && process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Missing required CSRF verification header.'
    });
  }

  next();
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please wait 15 minutes and try again.'
  }
});

// Each route gets its own counter so one action cannot block another
const emailActionLimiter = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please wait 15 minutes and try again.'
  }
});

export const registerRateLimiter = emailActionLimiter();
export const resendRateLimiter = emailActionLimiter();
export const forgotPasswordRateLimiter = emailActionLimiter();
export const passwordResetRateLimiter = emailActionLimiter();