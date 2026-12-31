import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { optionalAuth } from '../middleware/communityAccess.js';
import { validateRequest } from '../middleware/securityMiddleware.js';
import * as rules from '../validators/marketplaceValidators.js';
import * as market from '../controllers/marketplaceController.js';
import * as mod from '../controllers/marketplaceModerationController.js';
import { sellerProfile } from '../controllers/sellerProfileController.js';

const router = Router();
const write = [authenticateUser, rules.writeLimiter];

router.get('/marketplace/options', market.options);
router.get('/marketplace/my-listings', authenticateUser, market.myListings);

router.get('/marketplace/listings', market.listListings);
router.get('/marketplace/listings/:listingId', optionalAuth, market.getListing);
router.post('/marketplace/listings', write, rules.createRules, validateRequest, market.createListing);
router.put('/marketplace/listings/:listingId', write, rules.updateRules, validateRequest, market.updateListing);
router.patch('/marketplace/listings/:listingId/status', write, rules.statusRules, validateRequest, market.changeStatus);
router.delete('/marketplace/listings/:listingId', write, market.deleteListing);

router.get('/marketplace/sellers/:userId', sellerProfile);
router.post('/marketplace/listings/:listingId/reports', write, rules.reportRules, validateRequest, mod.createReport);

// Main admin: all neighborhoods. Local admin: only their own (checked in the controller).
router.get('/marketplace/moderation/reports', authenticateUser, mod.listReports);
router.patch('/marketplace/moderation/reports/:reportId', authenticateUser, rules.reviewRules, validateRequest, mod.reviewReport);
router.get('/marketplace/moderation/listings', authenticateUser, mod.listModerationListings);
router.patch('/marketplace/moderation/listings/:listingId', authenticateUser, rules.listingModerationRules, validateRequest, mod.moderateListing);

export default router;