import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { validateRequest, isValidObjectId } from '../middleware/securityMiddleware.js';
import {
  requireMainAdmin, requireApprovedNeighborhoodMember, requireNeighborhoodAdmin
} from '../middleware/neighborhoodAuth.js';
import * as rules from '../validators/neighborhoodValidators.js';
import * as pub from '../controllers/neighborhoodController.js';
import * as admin from '../controllers/neighborhoodAdminController.js';

const router = Router();
const mainAdmin = [authenticateUser, requireMainAdmin];
const checkId = (req, res, next) =>
  isValidObjectId(req.params.id) ? next() : pub.fail(res, 400, 'Invalid neighborhood ID.');
const own = [authenticateUser, checkId];

// "my" and "notifications" must stay above "/:slug"
router.get('/neighborhoods', pub.listNeighborhoods);
router.get('/neighborhoods/my', authenticateUser, pub.myNeighborhoods);
router.get('/neighborhoods/notifications', authenticateUser, pub.myNotifications);
router.patch('/neighborhoods/notifications/read', authenticateUser, pub.markNotificationsRead);
router.get('/neighborhoods/:slug', pub.getNeighborhood);

router.get('/neighborhoods/:id/membership', ...own, pub.myMembership);
router.delete('/neighborhoods/:id/membership', ...own, pub.leaveNeighborhood);
router.post('/neighborhoods/:id/join', ...own, rules.membershipLimiter, pub.joinNeighborhood);
router.post('/neighborhoods/:id/verification', ...own, rules.membershipLimiter,
  rules.verificationRules, validateRequest, pub.submitVerification);

router.get('/neighborhoods/:id/members', authenticateUser, requireApprovedNeighborhoodMember, pub.listMembers);
router.get('/neighborhoods/:id/admin/memberships', authenticateUser, requireNeighborhoodAdmin, admin.listMemberships);
router.patch('/neighborhoods/:id/admin/memberships/:membershipId', authenticateUser, requireNeighborhoodAdmin,
  rules.reviewRules, validateRequest, admin.reviewMembership);

router.get('/admin/neighborhoods', ...mainAdmin, admin.adminListNeighborhoods);
router.post('/admin/neighborhoods', ...mainAdmin, rules.neighborhoodCreateRules, validateRequest, admin.createNeighborhood);
router.put('/admin/neighborhoods/:id', ...mainAdmin, rules.neighborhoodUpdateRules, validateRequest, admin.updateNeighborhood);
router.patch('/admin/neighborhoods/:id/status', ...mainAdmin, rules.statusRules, validateRequest, admin.setNeighborhoodStatus);
router.patch('/admin/neighborhoods/:id/local-admins', ...mainAdmin, rules.localAdminRules, validateRequest, admin.setLocalAdmin);

export default router;