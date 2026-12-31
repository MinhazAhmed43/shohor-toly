import express from 'express';
import {
  register,
  login,
  refreshSession,
  logout,
  logoutAll,
  getCurrentUser,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword
} from '../controllers/authController.js';

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  submitMerchantApplication,
  getMyMerchantApplications,
  listMerchantApplicationsAdmin,
  reviewMerchantApplicationAdmin
} from '../controllers/userAndMerchantController.js';

import {
  authenticateUser,
  authorizeRoles,
  verifyCookieOrigin,
  loginRateLimiter,
  passwordResetRateLimiter,
  registerRateLimiter,
  resendRateLimiter,
  forgotPasswordRateLimiter
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Auth routes
router.post('/auth/register', registerRateLimiter, register);
router.post('/auth/login', loginRateLimiter, login);
router.post('/auth/refresh', verifyCookieOrigin, refreshSession);
router.post('/auth/logout', verifyCookieOrigin, logout);
router.post('/auth/logout-all', authenticateUser, logoutAll);
router.get('/auth/me', authenticateUser, getCurrentUser);

// Email verification
router.post('/auth/verify-email', verifyEmail);
router.post('/auth/resend-verification', authenticateUser, resendRateLimiter, resendVerification);

// Password recovery
router.post('/auth/forgot-password', forgotPasswordRateLimiter, forgotPassword);
router.post('/auth/reset-password', passwordResetRateLimiter, resetPassword);

// User self-service profile
router.get('/users/me', authenticateUser, getMyProfile);
router.put('/users/me', authenticateUser, updateMyProfile);
router.patch('/users/me/password', authenticateUser, changeMyPassword);

// Merchant applications
router.post('/merchant-applications', authenticateUser, authorizeRoles('user'), submitMerchantApplication);
router.get('/merchant-applications/me', authenticateUser, getMyMerchantApplications);

// Super Admin review endpoints
router.get(
  '/admin/merchant-applications',
  authenticateUser,
  authorizeRoles('admin'),
  listMerchantApplicationsAdmin
);
router.patch(
  '/admin/merchant-applications/:id/review',
  authenticateUser,
  authorizeRoles('admin'),
  reviewMerchantApplicationAdmin
);

export default router;