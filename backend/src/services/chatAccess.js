// All chat permission rules live here, so REST APIs and sockets use the same checks
import { Neighborhood, NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { User } from '../models/CoreModels.js';
import { Conversation, UserBlock } from '../models/ChatModels.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

export const pairKeyOf = (a, b) => [String(a), String(b)].sort().join(':');

// Returns null if the user may not enter this neighborhood's group chat
export async function groupAccess(user, neighborhoodId) {
  if (!isValidObjectId(neighborhoodId)) return null;
  const neighborhood = await Neighborhood.findById(neighborhoodId);
  if (!neighborhood) return null;
  if (user.role === 'admin') return { neighborhood, canModerate: true };
  if (neighborhood.status !== 'active') return null;
  const membership = await NeighborhoodMembership.findOne({
    user: user._id, neighborhood: neighborhood._id, status: 'approved'
  }).lean();
  if (!membership) return null;
  return { neighborhood, canModerate: membership.membershipRole === 'local_admin' };
}

export async function shareNeighborhood(userA, userB) {
  const mine = await NeighborhoodMembership.find({ user: userA, status: 'approved' })
    .distinct('neighborhood');
  const active = await Neighborhood.find({ _id: { $in: mine }, status: 'active' }).distinct('_id');
  return Boolean(await NeighborhoodMembership.exists({
    user: userB, status: 'approved', neighborhood: { $in: active }
  }));
}

export const isBlockedBetween = async (a, b) => Boolean(await UserBlock.exists({
  $or: [{ blocker: a, blocked: b }, { blocker: b, blocked: a }]
}));

// Both active, share a neighborhood, and neither has blocked the other
export async function canSendPrivate(user, otherId) {
  if (!isValidObjectId(otherId) || String(otherId) === String(user._id)) return false;
  if (!(await User.exists({ _id: otherId, isActive: true }))) return false;
  if (await isBlockedBetween(user._id, otherId)) return false;
  return shareNeighborhood(user._id, otherId);
}

// Used before reading or sending in any conversation. Admin role never opens a private chat.
export async function conversationAccess(user, conversationId) {
  if (!isValidObjectId(conversationId)) return null;
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;
  if (conversation.type === 'neighborhood_group') {
    const access = await groupAccess(user, conversation.neighborhood);
    return access && { conversation, canSend: true, canModerate: access.canModerate };
  }
  const me = String(user._id);
  if (!conversation.participants.some((p) => String(p) === me)) return null;
  const other = conversation.participants.find((p) => String(p) !== me);
  return { conversation, otherId: other, canSend: await canSendPrivate(user, other), canModerate: false };
}