import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { canRead, loadAccess } from '../middleware/communityAccess.js';
import { requireMainAdmin, requireApprovedNeighborhoodMember } from '../middleware/neighborhoodAuth.js';
import { setDirectoryPrivacy } from '../controllers/neighborhoodController.js';
import * as stats from '../controllers/neighborhoodStatsController.js';
import * as map from '../controllers/neighborhoodMapController.js';

const router = Router();
const base = '/neighborhoods/:neighborhoodId';

router.get(`${base}/stats`, ...canRead, stats.publicStats);
router.get(`${base}/activity`, ...canRead, stats.activitySummary);
router.get(`${base}/admin-stats`, authenticateUser, loadAccess, stats.adminStats);

router.get(`${base}/map`, ...canRead, map.getMap);
router.post(`${base}/map/places`, authenticateUser, loadAccess, map.createPlace);
router.put(`${base}/map/places/:placeId`, authenticateUser, loadAccess, map.updatePlace);
router.delete(`${base}/map/places/:placeId`, authenticateUser, loadAccess, map.deletePlace);

router.patch('/neighborhoods/:id/directory-privacy',
  authenticateUser, requireApprovedNeighborhoodMember, setDirectoryPrivacy);

router.get('/admin/neighborhood-stats', authenticateUser, requireMainAdmin, stats.platformStats);
router.get('/admin/neighborhoods/:id/admin-history', authenticateUser, requireMainAdmin, stats.adminHistory);

export default router;