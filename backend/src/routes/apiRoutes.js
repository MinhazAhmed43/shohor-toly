
import { Router } from 'express';

import { getDbStatus } from '../config/db.js';
import {
  validateRequest,
  isValidObjectId
} from '../middleware/securityMiddleware.js';

import {
  authenticateUser,
  authorizeRoles
} from '../middleware/authMiddleware.js';

import {
  businessValidationRules,
  offerValidationRules,
  reportValidationRules,
  reviewValidationRules
} from '../validators/apiValidators.js';

import {
  getBusinesses,
  getBusinessByIdOrSlug,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  getOffers,
  getOfferById,
  getOffersByBusiness,
  createOffer,
  updateOffer,
  deleteOffer,
  getMerchantOffers,
  createMerchantOffer,
  updateMerchantOffer,
  deleteMerchantOffer,
  getAdminOffers,
  reviewAdminOffer,
  getReviewsByBusiness,
  createReview
} from '../controllers/businessOfferController.js';

import {
  getCategories,
  getCategoryById,
  getAreas,
  getAreaById,
  getPlaces,
  getPlaceById,
  getTransportRoutes,
  getTransportRouteById,
  getTransportStops,
  getTransportSchedules,
  getTransportFares,
  getReports,
  getReportById,
  createReport,
  getEvents,
  getEventById,
  getEmergencyContacts,
  getEmergencyContactById
} from '../controllers/cityServicesController.js';

import {
  getMerchantBusinesses,
  createMerchantBusiness,
  updateMerchantBusiness,
  archiveMerchantBusiness,
  getMerchantDashboard,
  listAdminBusinesses,
  reviewAdminBusiness,
  getMerchantNotifications,
  markMerchantNotificationRead
} from '../controllers/merchantBusinessController.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Shohor Toly Backend API',
    status: 'ok',
    database: getDbStatus(),
    timestamp: new Date().toISOString()
  });
});

// Public businesses
router.get('/businesses', getBusinesses);
router.get('/businesses/:id', getBusinessByIdOrSlug);

// Admin-only legacy business management
router.post(
  '/businesses',
  authenticateUser,
  authorizeRoles('admin'),
  businessValidationRules,
  validateRequest,
  createBusiness
);

router.put(
  '/businesses/:id',
  authenticateUser,
  authorizeRoles('admin'),
  updateBusiness
);

router.delete(
  '/businesses/:id',
  authenticateUser,
  authorizeRoles('admin'),
  deleteBusiness
);

// Merchant business management
router.get(
  '/merchant/businesses',
  authenticateUser,
  authorizeRoles('merchant'),
  getMerchantBusinesses
);

router.post(
  '/merchant/businesses',
  authenticateUser,
  authorizeRoles('merchant'),
  createMerchantBusiness
);

router.put(
  '/merchant/businesses/:id',
  authenticateUser,
  authorizeRoles('merchant'),
  updateMerchantBusiness
);

router.delete(
  '/merchant/businesses/:id',
  authenticateUser,
  authorizeRoles('merchant'),
  archiveMerchantBusiness
);

router.get(
  '/merchant/dashboard',
  authenticateUser,
  authorizeRoles('merchant'),
  getMerchantDashboard
);

// Merchant notifications
router.get(
  '/merchant/notifications',
  authenticateUser,
  authorizeRoles('merchant'),
  getMerchantNotifications
);

router.patch(
  '/merchant/notifications/:id/read',
  authenticateUser,
  authorizeRoles('merchant'),
  markMerchantNotificationRead
);

// Admin business verification
router.get(
  '/admin/businesses',
  authenticateUser,
  authorizeRoles('admin'),
  listAdminBusinesses
);

router.patch(
  '/admin/businesses/:id/review',
  authenticateUser,
  authorizeRoles('admin'),
  reviewAdminBusiness
);

// Public offers
router.get('/offers', getOffers);
router.get('/offers/business/:businessId', getOffersByBusiness);
router.get('/offers/:id', getOfferById);

// Merchant offer management
router.get(
  '/merchant/offers',
  authenticateUser,
  authorizeRoles('merchant'),
  getMerchantOffers
);

router.post(
  '/merchant/offers',
  authenticateUser,
  authorizeRoles('merchant'),
  offerValidationRules,
  validateRequest,
  createMerchantOffer
);

router.put(
  '/merchant/offers/:id',
  authenticateUser,
  authorizeRoles('merchant'),
  updateMerchantOffer
);

router.delete(
  '/merchant/offers/:id',
  authenticateUser,
  authorizeRoles('merchant'),
  deleteMerchantOffer
);

// Admin offer management and approval
router.get(
  '/admin/offers',
  authenticateUser,
  authorizeRoles('admin'),
  getAdminOffers
);

router.patch(
  '/admin/offers/:id/review',
  authenticateUser,
  authorizeRoles('admin'),
  reviewAdminOffer
);

// Legacy admin offer management
router.post(
  '/offers',
  authenticateUser,
  authorizeRoles('admin'),
  offerValidationRules,
  validateRequest,
  createOffer
);

router.put(
  '/offers/:id',
  authenticateUser,
  authorizeRoles('admin'),
  updateOffer
);

router.delete(
  '/offers/:id',
  authenticateUser,
  authorizeRoles('admin'),
  deleteOffer
);

// Categories and areas
router.get('/categories', getCategories);
router.get('/categories/:id', getCategoryById);
router.get('/areas', getAreas);
router.get('/areas/:id', getAreaById);

// Places
router.get('/places', getPlaces);
router.get('/places/:id', getPlaceById);

// Transport
router.get('/transport/routes', getTransportRoutes);
router.get('/transport/routes/:id', getTransportRouteById);
router.get('/transport/stops', getTransportStops);
router.get('/transport/schedules', getTransportSchedules);
router.get('/transport/fares', getTransportFares);

// Community reports
router.get('/reports', getReports);
router.get('/reports/:id', getReportById);

router.post(
  '/reports',
  authenticateUser,
  reportValidationRules,
  validateRequest,
  createReport
);

// Events
router.get('/events', getEvents);
router.get('/events/:id', getEventById);

// Emergency
router.get('/emergency', getEmergencyContacts);
router.get('/emergency/:id', getEmergencyContactById);

// Reviews
router.get('/reviews/business/:businessId', getReviewsByBusiness);

router.post(
  '/reviews',
  authenticateUser,
  reviewValidationRules,
  validateRequest,
  createReview
);

export default router;
