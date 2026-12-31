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
  reviewValidationRules,
  transportRouteCreateRules,
  transportRouteUpdateRules,
  transportStopCreateRules,
  transportStopUpdateRules,
  transportScheduleCreateRules,
  transportScheduleUpdateRules,
  transportFareCreateRules,
  transportFareUpdateRules,
  transportRequestRules,
  transportSearchQueryRules,
  transportRouteQueryRules,
  vehicleCreateRules,
  vehicleUpdateRules,
  vehicleStatusRules,
  manualUpdateCreateRules,
  manualUpdateEditRules,
  publicVehicleQueryRules,
  statusSummaryQueryRules,
  vehicleHistoryQueryRules,
  adminVehicleListQueryRules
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
  getPlaceById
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

import {
  getTransportRoutes,
  getTransportRouteById,
  getRouteStops,
  getRouteSchedules,
  getRouteFares,
  searchTransportRoutes,
  getTransportMapData,
  getTransportTypes,
  adminListRoutes,
  adminGetRoute,
  adminCreateRoute,
  adminUpdateRoute,
  adminSetRouteStatus,
  adminDeleteRoute,
  adminCreateStop,
  adminUpdateStop,
  adminDeleteStop,
  adminCreateSchedule,
  adminUpdateSchedule,
  adminDeleteSchedule,
  adminCreateFare,
  adminUpdateFare,
  adminDeleteFare
} from '../controllers/transportController.js';

import {
  transportRequestLimiter,
  createRouteRequest,
  getMyRouteRequests,
  withdrawRouteRequest,
  adminListRouteRequests,
  adminReviewRouteRequest
} from '../controllers/transportRequestController.js';

import { authenticateDevice } from '../middleware/deviceAuthMiddleware.js';

import {
  gpsIpLimiter,
  gpsVehicleLimiter,
  receiveGpsUpdate,
  getPublicRouteStatus,
  getPublicVehicles,
  getPublicVehicleLocation,
  getPublicStatusSummary,
  adminListVehicles,
  adminGetVehicle,
  adminRegisterVehicle,
  adminUpdateVehicle,
  adminSetVehicleStatus,
  adminRotateDeviceKey,
  adminRevokeDeviceKey,
  adminGetVehicleHistory,
  adminCreateManualUpdate,
  adminCorrectManualUpdate
} from '../controllers/trackingController.js';

const router = Router();

// Every admin transport endpoint needs a logged-in admin
const adminOnly = [authenticateUser, authorizeRoles('admin')];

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

// Public transport (Phase 9)
router.get('/transport/routes', getTransportRoutes);
router.get('/transport/types', getTransportTypes);
router.get('/transport/search', transportSearchQueryRules, validateRequest, searchTransportRoutes);
router.get('/transport/map', getTransportMapData);
router.get('/transport/routes/:id', transportRouteQueryRules, validateRequest, getTransportRouteById);
router.get('/transport/routes/:id/stops', getRouteStops);
router.get(
  '/transport/routes/:id/schedules',
  transportRouteQueryRules,
  validateRequest,
  getRouteSchedules
);
router.get('/transport/routes/:id/fares', transportRouteQueryRules, validateRequest, getRouteFares);

// Transport status and vehicle tracking (Phase 11) - public, read only
router.get('/transport/routes/:id/status', getPublicRouteStatus);
router.get('/transport/status-summary', statusSummaryQueryRules, validateRequest, getPublicStatusSummary);
router.get('/transport/vehicles', publicVehicleQueryRules, validateRequest, getPublicVehicles);
router.get('/transport/vehicles/:id/location', getPublicVehicleLocation);

// GPS devices send positions here. They log in with a per-vehicle device key, not with a user token.
router.post(
  '/transport/tracking/gps',
  gpsIpLimiter,
  gpsVehicleLimiter,
  authenticateDevice,
  receiveGpsUpdate
);

// Route requests from users (logged-in users only)
router.post(
  '/transport/requests',
  authenticateUser,
  transportRequestLimiter,
  transportRequestRules,
  validateRequest,
  createRouteRequest
);
router.get('/transport/requests/mine', authenticateUser, getMyRouteRequests);
router.delete('/transport/requests/:id', authenticateUser, withdrawRouteRequest);

// Admin vehicle tracking management (Phase 11)
router.get('/admin/transport/vehicles', ...adminOnly, adminVehicleListQueryRules, validateRequest, adminListVehicles);
router.post('/admin/transport/vehicles', ...adminOnly, vehicleCreateRules, validateRequest, adminRegisterVehicle);
router.get('/admin/transport/vehicles/:id', ...adminOnly, adminGetVehicle);
router.put('/admin/transport/vehicles/:id', ...adminOnly, vehicleUpdateRules, validateRequest, adminUpdateVehicle);
router.patch(
  '/admin/transport/vehicles/:id/status',
  ...adminOnly,
  vehicleStatusRules,
  validateRequest,
  adminSetVehicleStatus
);
router.post('/admin/transport/vehicles/:id/device-key', ...adminOnly, adminRotateDeviceKey);
router.delete('/admin/transport/vehicles/:id/device-key', ...adminOnly, adminRevokeDeviceKey);
router.get(
  '/admin/transport/vehicles/:id/history',
  ...adminOnly,
  vehicleHistoryQueryRules,
  validateRequest,
  adminGetVehicleHistory
);
router.post(
  '/admin/transport/manual-updates',
  ...adminOnly,
  manualUpdateCreateRules,
  validateRequest,
  adminCreateManualUpdate
);
router.patch(
  '/admin/transport/manual-updates/:id',
  ...adminOnly,
  manualUpdateEditRules,
  validateRequest,
  adminCorrectManualUpdate
);

// Admin transport management (Phase 9)
router.get('/admin/transport/requests', ...adminOnly, adminListRouteRequests);
router.patch('/admin/transport/requests/:id/review', ...adminOnly, adminReviewRouteRequest);
router.get('/admin/transport/routes', ...adminOnly, adminListRoutes);
router.get('/admin/transport/routes/:id', ...adminOnly, adminGetRoute);
router.post(
  '/admin/transport/routes',
  ...adminOnly,
  transportRouteCreateRules,
  validateRequest,
  adminCreateRoute
);
router.put(
  '/admin/transport/routes/:id',
  ...adminOnly,
  transportRouteUpdateRules,
  validateRequest,
  adminUpdateRoute
);
router.patch('/admin/transport/routes/:id/status', ...adminOnly, adminSetRouteStatus);
router.delete('/admin/transport/routes/:id', ...adminOnly, adminDeleteRoute);

router.post(
  '/admin/transport/stops',
  ...adminOnly,
  transportStopCreateRules,
  validateRequest,
  adminCreateStop
);
router.put(
  '/admin/transport/stops/:id',
  ...adminOnly,
  transportStopUpdateRules,
  validateRequest,
  adminUpdateStop
);
router.delete('/admin/transport/stops/:id', ...adminOnly, adminDeleteStop);

router.post(
  '/admin/transport/schedules',
  ...adminOnly,
  transportScheduleCreateRules,
  validateRequest,
  adminCreateSchedule
);
router.put(
  '/admin/transport/schedules/:id',
  ...adminOnly,
  transportScheduleUpdateRules,
  validateRequest,
  adminUpdateSchedule
);
router.delete('/admin/transport/schedules/:id', ...adminOnly, adminDeleteSchedule);

router.post(
  '/admin/transport/fares',
  ...adminOnly,
  transportFareCreateRules,
  validateRequest,
  adminCreateFare
);
router.put(
  '/admin/transport/fares/:id',
  ...adminOnly,
  transportFareUpdateRules,
  validateRequest,
  adminUpdateFare
);
router.delete('/admin/transport/fares/:id', ...adminOnly, adminDeleteFare);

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