import { Router } from 'express';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';
import * as admin from '../controllers/adminManagementController.js';

const router = Router();
const base = '/admin/management';
// Main Admin only. The role is read from the database on every request.
const mainAdmin = [authenticateUser, authorizeRoles('admin')];

router.get(`${base}/admins`, ...mainAdmin, admin.listAdmins);
router.get(`${base}/users`, ...mainAdmin, admin.searchUsers);
router.get(`${base}/audit`, ...mainAdmin, admin.listAudit);
router.post(`${base}/main-admins`, ...mainAdmin, admin.addMainAdmin);
router.delete(`${base}/main-admins/:userId`, ...mainAdmin, admin.removeMainAdmin);
router.put(`${base}/local-admins`, ...mainAdmin, admin.assignLocalAdmin);
router.delete(`${base}/local-admins/:membershipId`, ...mainAdmin, admin.removeLocalAdmin);

export default router;