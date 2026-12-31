import { Server } from 'socket.io';
import { User } from '../models/CoreModels.js';
import { NeighborhoodMembership } from '../models/NeighborhoodModels.js';
import { Conversation } from '../models/ChatModels.js';
import { Notification } from '../models/NotificationModel.js';
import { conversationAccess } from '../services/chatAccess.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

const roomOf = (id) => `conversation:${id}`;
const userRoom = (id) => `user:${id}`;
// Socket.IO needs plain JSON, not MongoDB ObjectIds
const plain = (data) => JSON.parse(JSON.stringify(data));

const activeUser = (id) => User.findOne({ _id: id, isActive: true });

export function setupChatSocket(httpServer, app) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
    maxHttpBufferSize: 10000
  });

  // Same JWT access token as the REST API
  io.use(async (socket, next) => {
    try {
      const decoded = verifyAccessToken(socket.handshake.auth?.token);
      if (!(await activeUser(decoded.sub))) return next(new Error('UNAUTHORIZED'));
      socket.data.userId = String(decoded.sub);
      socket.data.expiresAt = decoded.exp * 1000;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, expiresAt } = socket.data;
    socket.join(userRoom(userId));
    // drop the connection when the token expires; the browser reconnects with a new one
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()));

    const goOffline = async (room) => {
      const others = await io.in(room).fetchSockets();
      const stillHere = others.some((s) => s.id !== socket.id && s.data.userId === userId);
      if (!stillHere) socket.to(room).emit('presence', { userId, online: false });
    };

    // The only way into a conversation room: permission is checked here
    socket.on('conversation:join', async (conversationId, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const user = await activeUser(userId);
        const access = user && (await conversationAccess(user, String(conversationId)));
        if (!access) return reply({ success: false });
        const room = roomOf(access.conversation._id);
        await socket.join(room);
        // blocked users do not see each other online
        if (!access.canSend) return reply({ success: true, online: [] });
        const sockets = await io.in(room).fetchSockets();
        socket.to(room).emit('presence', { userId, online: true });
        reply({ success: true, online: [...new Set(sockets.map((s) => s.data.userId))] });
      } catch (err) {
        console.error(`[Chat socket] ${err.message}`);
        reply({ success: false });
      }
    });

    socket.on('conversation:leave', async (conversationId) => {
      const room = roomOf(conversationId);
      if (!socket.rooms.has(room)) return;
      await goOffline(room);
      socket.leave(room);
    });

    socket.on('disconnecting', () => {
      clearTimeout(timer);
      [...socket.rooms].filter((r) => r.startsWith('conversation:'))
        .forEach((room) => goOffline(room).catch(() => {}));
    });
  });

  // Check permission again at delivery time: a user may have been suspended after joining
  async function deliver(room, event, data) {
    const conversationId = room.split(':')[1];
    const allowed = new Map();
    for (const s of await io.in(room).fetchSockets()) {
      const id = s.data.userId;
      if (!allowed.has(id)) {
        const user = await activeUser(id);
        allowed.set(id, Boolean(user && (await conversationAccess(user, conversationId))));
      }
      if (allowed.get(id)) s.emit(event, plain(data));
      else s.leave(room);
    }
    if (event === 'message:new') {
      const viewing = [...allowed].filter(([, ok]) => ok).map(([id]) => id);
      await refreshLists(conversationId, String(data.sender?._id), viewing);
    }
  }

  // Reloads conversation lists and notifies people who are not viewing the chat. No message text is sent.
  async function refreshLists(conversationId, senderId, viewing) {
    const conversation = await Conversation.findById(conversationId).lean();
    if (!conversation) return;
    const users = conversation.type === 'private'
      ? conversation.participants
      : await NeighborhoodMembership.find({ neighborhood: conversation.neighborhood, status: 'approved' })
        .distinct('user');
    if (!users.length) return;

    const isPrivate = conversation.type === 'private';
    const type = isPrivate ? 'chat_private_message' : 'chat_group_message';
    const title = isPrivate ? 'New private message' : 'New neighborhood group message';
    const skip = new Set([senderId, ...viewing]);
    // only one unread notification per person and conversation
    const operations = users.filter((u) => !skip.has(String(u))).map((recipient) => ({
      updateOne: {
        filter: { recipient, type, relatedConversation: conversation._id, isRead: false },
        update: { $setOnInsert: { title, message: title, relatedNeighborhood: conversation.neighborhood } },
        upsert: true
      }
    }));
    if (operations.length) await Notification.bulkWrite(operations);
    io.to(users.map(userRoom)).emit('conversation:updated', { conversationId });
  }

  // chatController calls io.to(room).emit(...), so every message goes through deliver()
  app.set('io', {
    to: (room) => ({
      emit: (event, data) => {
        deliver(room, event, data).catch((err) => console.error(`[Chat socket] ${err.message}`));
      }
    })
  });

  return io;
}