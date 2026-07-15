import { Router } from "express";
import Room from "../models/Room.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// List all rooms (group + DM) the current user belongs to, most recently
// active first - this is what populates the sidebar.
router.get("/", requireAuth, async (req, res) => {
  const rooms = await Room.find({ members: req.user.id })
    .populate("members", "username avatarUrl isOnline lastSeen")
    .sort({ lastMessageAt: -1 });
  res.json(rooms);
});

// Create a group room
router.post("/group", requireAuth, async (req, res) => {
  const { name, memberIds } = req.body;
  if (!name || !Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ error: "name and memberIds required" });
  }
  const members = [...new Set([req.user.id, ...memberIds])];
  const room = await Room.create({ type: "group", name, members, createdBy: req.user.id });
  const populated = await room.populate("members", "username avatarUrl isOnline lastSeen");

  // Tell each member's already-connected socket(s) about the new room so
  // they can join its channel immediately, without needing to reconnect.
  const io = req.app.get("io");
  members.forEach((memberId) => io.to(`user:${memberId}`).emit("room:created", populated));

  res.status(201).json(populated);
});

// Get-or-create a DM room with another user. Idempotent: calling this
// twice for the same pair returns the same room instead of creating
// duplicates, thanks to the unique dmKey index on the Room model.
router.post("/dm/:otherUserId", requireAuth, async (req, res) => {
  const dmKey = Room.buildDmKey(req.user.id, req.params.otherUserId);
  let room = await Room.findOne({ dmKey }).populate("members", "username avatarUrl isOnline lastSeen");
  let isNew = false;
  if (!room) {
    room = await Room.create({
      type: "dm",
      members: [req.user.id, req.params.otherUserId],
      dmKey,
      createdBy: req.user.id,
    });
    room = await room.populate("members", "username avatarUrl isOnline lastSeen");
    isNew = true;
  }

  if (isNew) {
    const io = req.app.get("io");
    [req.user.id, req.params.otherUserId].forEach((memberId) =>
      io.to(`user:${memberId}`).emit("room:created", room)
    );
  }

  res.json(room);
});

export default router;
