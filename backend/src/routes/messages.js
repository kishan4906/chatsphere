import { Router } from "express";
import Message from "../models/Message.js";
import Room from "../models/Room.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Paginated message history for a room. Sockets only carry *new* messages
// going forward - history is always fetched over REST, which is simpler
// to paginate/cache than replaying it through a socket event.
router.get("/:roomId", requireAuth, async (req, res) => {
  const room = await Room.findById(req.params.roomId);
  if (!room || !room.members.some((m) => m.toString() === req.user.id)) {
    return res.status(403).json({ error: "Not a member of this room" });
  }

  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const before = req.query.before ? new Date(req.query.before) : new Date();

  const messages = await Message.find({ room: room._id, createdAt: { $lt: before } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("sender", "username avatarUrl");

  res.json(messages.reverse()); // oldest-first for easy rendering
});

export default router;
