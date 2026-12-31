import { Notification } from '../models/NotificationModel.js';
import { NeighborhoodMembership } from '../models/NeighborhoodModels.js';

export const notifyUser = (recipient, type, title, neighborhood) =>
  Notification.create({
    recipient, type, title,
    message: `${title} (${neighborhood.name})`.slice(0, 1000),
    relatedNeighborhood: neighborhood._id
  });

// All approved members except the person who did the action
export async function notifyMembers(neighborhood, actorId, type, title) {
  const users = await NeighborhoodMembership.find({
    neighborhood: neighborhood._id, status: 'approved', user: { $ne: actorId }
  }).distinct('user');
  if (!users.length) return;
  const short = title.slice(0, 160);
  await Notification.insertMany(users.map((recipient) => ({
    recipient, type, title: short,
    message: `${short} (${neighborhood.name})`,
    relatedNeighborhood: neighborhood._id
  })));
}