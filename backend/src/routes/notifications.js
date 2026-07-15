import { Router } from "express";
import Notification from "../models/Notification.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const notifications = await Notification.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("room", "name type")
    .populate("message", "content sender");
  res.json(notifications);
});

router.post("/:id/read", requireAuth, async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, user: req.user.id },
    { $set: { read: true } }
  );
  res.json({ ok: true });
});

router.post("/read-all", requireAuth, async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { $set: { read: true } });
  res.json({ ok: true });
});

export default router;
