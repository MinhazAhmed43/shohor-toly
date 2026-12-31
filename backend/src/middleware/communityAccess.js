import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { authenticateUser } from './authMiddleware.js';
import { isValidObjectId } from './securityMiddleware.js';

// Public visitors pass through. A token, if sent, must be valid (so the client can refresh it).
export const optionalAuth = (req, res, next) =>
  req.headers.authorization ? authenticateUser(req, res, next) : next();

// Sets req.neighborhood and req.access for everything under /neighborhoods/:neighborhoodId
export async function loadAccess(req, res, next) {
  try {
    const { neighborhoodId } = req.params;
    if (!isValidObjectId(neighborhoodId)) {
      return res.status(400).json({ success: false, message: 'Invalid neighborhood ID.' });
    }
    const neighborhood = await Neighborhood.findById(neighborhoodId);
    const isMainAdmin = req.user?.role === 'admin';
    if (!neighborhood || (neighborhood.status !== 'active' && !isMainAdmin)) {
      return res.status(404).json({ success: false, message: 'Neighborhood not found.' });
    }
    const membership = req.user
      ? await NeighborhoodMembership.findOne({
          user: req.user._id, neighborhood: neighborhood._id, status: 'approved'
        }).lean()
      : null;
    req.neighborhood = neighborhood;
    req.access = {
      isMember: isMainAdmin || Boolean(membership),
      isAdmin: isMainAdmin || membership?.membershipRole === 'local_admin'
    };
    next();
  } catch (err) {
    next(err);
  }
}

export const requireMember = [
  authenticateUser,
  loadAccess,
  (req, res, next) =>
    req.access.isMember
      ? next()
      : res.status(403).json({ success: false, message: 'Only approved members of this neighborhood can do this.' })
];

export const canRead = [optionalAuth, loadAccess];

// Base filter for every read: right neighborhood, not removed, visibility respected
export const readable = (req) => ({
  neighborhood: req.neighborhood._id,
  moderationState: 'active',
  ...(req.access.isMember ? {} : { visibility: 'public' })
});

export const isOwner = (req, doc) =>
  Boolean(req.user) && String(doc.author?._id || doc.author) === String(req.user._id);