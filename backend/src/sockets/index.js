import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Room from "../models/Room.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";

/**
 * Sets up the Socket.io layer on top of the existing HTTP server.
 *
 * Design notes:
 *  - Auth happens ONCE at handshake time (via middleware below), not per
 *    event. Every event handler can trust `socket.userId` is a verified
 *    identity without re-checking a token on every message.
 *  - We join the socket to a Socket.io "room" per chat room the user
 *    belongs to, right after connecting. This means broadcasting a new
 *    message is just `io.to(roomId).emit(...)` - Socket.io handles the
 *    fan-out to every connected member automatically, whether it's a
 *    2-person DM or a 50-person group room. Same code path for both.
 *  - Presence (online/offline) is tracked with a simple in-memory map of
 *    userId -> count of open sockets, since one user can have multiple
 *    tabs/devices connected at once. Only flip to "offline" when the
 *    LAST socket for that user disconnects.
 */
export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" },
  });

  // userId -> number of currently open sockets for that user
  const onlineCounts = new Map();

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
      socket.userId = payload.id;
      socket.username = payload.username;
      next();
    } catch {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", async (socket) => {
    const { userId } = socket;

    // --- Presence: mark online on first connection from this user ---
    const prevCount = onlineCounts.get(userId) || 0;
    onlineCounts.set(userId, prevCount + 1);
    if (prevCount === 0) {
      await User.findByIdAndUpdate(userId, { isOnline: true });
      const rooms = await Room.find({ members: userId }, "_id");
      rooms.forEach((r) => io.to(r._id.toString()).emit("presence:update", { userId, isOnline: true }));
    }

    // Join a Socket.io room for every chat room this user belongs to,
    // so future broadcasts just target the room ID.
    const myRooms = await Room.find({ members: userId }, "_id");
    myRooms.forEach((r) => socket.join(r._id.toString()));

    // Rooms created AFTER this socket already connected (e.g. someone
    // starts a new DM/group with this user mid-session) aren't picked up
    // by the join loop above. The REST room-creation routes emit
    // "room:created" to each member's personal `user:<id>` channel; the
    // client responds by asking this socket to join that room's channel.
    socket.on("room:join", async ({ roomId }) => {
      const room = await Room.findById(roomId);
      if (room?.members.some((m) => m.toString() === userId)) {
        socket.join(roomId);
      }
    });

    // --- Send a message ---
    socket.on("message:send", async ({ roomId, content, attachment }, ack) => {
      const room = await Room.findById(roomId);
      if (!room || !room.members.some((m) => m.toString() === userId)) {
        return ack?.({ error: "Not a member of this room" });
      }

      const message = await Message.create({
        room: roomId,
        sender: userId,
        content: content || "",
        attachment,
        readBy: [userId], // sender has implicitly "read" their own message
      });
      await Room.findByIdAndUpdate(roomId, { lastMessageAt: new Date() });

      const populated = await message.populate("sender", "username avatarUrl");
      io.to(roomId).emit("message:new", populated);

      // Create in-app notifications for every OTHER member of the room
      const recipients = room.members.filter((m) => m.toString() !== userId);
      await Notification.insertMany(
        recipients.map((recipientId) => ({
          user: recipientId,
          type: "new_message",
          room: roomId,
          message: message._id,
        }))
      );
      recipients.forEach((recipientId) =>
        io.to(`user:${recipientId}`).emit("notification:new", {
          type: "new_message",
          roomId,
          preview: content?.slice(0, 80),
          from: socket.username,
        })
      );

      ack?.({ ok: true, message: populated });
    });

    // Also join a personal room keyed by user ID, so we can target
    // notifications at a specific user regardless of which chat room
    // they're currently viewing.
    socket.join(`user:${userId}`);

    // --- Typing indicators (ephemeral - not persisted) ---
    socket.on("typing:start", ({ roomId }) => {
      socket.to(roomId).emit("typing:update", { roomId, userId, isTyping: true });
    });
    socket.on("typing:stop", ({ roomId }) => {
      socket.to(roomId).emit("typing:update", { roomId, userId, isTyping: false });
    });

    // --- Read receipts ---
    socket.on("message:read", async ({ roomId, messageId }) => {
      await Message.findByIdAndUpdate(messageId, { $addToSet: { readBy: userId } });
      io.to(roomId).emit("message:read-update", { messageId, userId });
    });

    // --- Disconnect: only flip to offline once ALL of this user's
    //     sockets (tabs/devices) have disconnected ---
    socket.on("disconnect", async () => {
      const count = (onlineCounts.get(userId) || 1) - 1;
      if (count <= 0) {
        onlineCounts.delete(userId);
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
        const rooms = await Room.find({ members: userId }, "_id");
        rooms.forEach((r) =>
          io.to(r._id.toString()).emit("presence:update", { userId, isOnline: false })
        );
      } else {
        onlineCounts.set(userId, count);
      }
    });
  });

  return io;
}
