import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { authorizeRoles } from './authMiddleware.js';
import { isValidObjectId } from './securityMiddleware.js';

export const requireMainAdmin = authorizeRoles('admin');

const requireMembership = (role) => async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid neighborhood ID.' });
    }
    const neighborhood = await Neighborhood.findById(id);
    const isMainAdmin = req.user.role === 'admin';
    if (!neighborhood || (neighborhood.status !== 'active' && !isMainAdmin)) {
      return res.status(404).json({ success: false, message: 'Neighborhood not found.' });
    }
    if (!isMainAdmin) {
      const filter = { user: req.user._id, neighborhood: id, status: 'approved' };
      if (role) filter.membershipRole = role;
      if (!(await NeighborhoodMembership.exists(filter))) {
        return res.status(403).json({ success: false, message: 'You do not have access to this neighborhood.' });
      }
    }
    req.neighborhood = neighborhood;
    next();
  } catch (err) {
    next(err);
  }
};

export const requireApprovedNeighborhoodMember = requireMembership();
export const requireNeighborhoodAdmin = requireMembership('local_admin');