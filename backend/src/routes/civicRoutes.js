// FILE: backend/src/routes/civicRoutes.js (NEW)
import { Router } from 'express';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/securityMiddleware.js';
import {
  reportCreateRules, reportUpdateRules, reportReviewRules, reportLimiter
} from '../validators/civicValidators.js';
import * as community from '../controllers/communityController.js';
import * as admin from '../controllers/civicAdminController.js';
import { publicEvents, publicEmergency, publicCity } from '../controllers/civicPublicController.js';

const router = Router();
const adminOnly = [authenticateUser, authorizeRoles('admin')];

// Community reports ("my" and "notifications" must stay above "/:id")
router.get('/reports', community.listPublicReports);
router.post('/reports', authenticateUser, reportLimiter, reportCreateRules, validateRequest, community.createCommunityReport);
router.get('/reports/my', authenticateUser, community.listMyReports);
router.get('/reports/notifications', authenticateUser, community.listMyReportNotifications);
router.patch('/reports/notifications/:id/read', authenticateUser, community.markReportNotificationRead);
router.get('/reports/:id', community.getPublicReport);
router.patch('/reports/:id', authenticateUser, reportUpdateRules, validateRequest, community.updateMyReport);
router.delete('/reports/:id', authenticateUser, community.withdrawMyReport);

// Public directory
router.get('/events', publicEvents.list);
router.get('/events/:id', publicEvents.getOne);
router.get('/emergency', publicEmergency.list);
router.get('/emergency/:id', publicEmergency.getOne);
router.get('/city-information', publicCity.list);
router.get('/city-information/:id', publicCity.getOne);

// Admin
router.get('/admin/civic/reports', ...adminOnly, admin.adminListReports);
router.patch('/admin/civic/reports/:id', ...adminOnly, reportReviewRules, validateRequest, admin.adminReviewReport);
router.get('/admin/civic/:type', ...adminOnly, admin.adminList);
router.post('/admin/civic/:type', ...adminOnly, admin.adminCreate);
router.patch('/admin/civic/:type/:id', ...adminOnly, admin.adminUpdate);
router.delete('/admin/civic/:type/:id', ...adminOnly, admin.adminDelete);

export default router;