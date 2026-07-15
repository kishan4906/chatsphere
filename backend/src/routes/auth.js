import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken, requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: "username, email, password required" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, passwordHash });
    res.status(201).json({ id: user._id, username: user.username });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "User already exists" });
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = signToken(user);
  res.json({ token, user: { id: user._id, username: user.username, avatarUrl: user.avatarUrl } });
});

// Used by the frontend to look up other users to start a DM with
router.get("/users", requireAuth, async (req, res) => {
  const users = await User.find(
    { _id: { $ne: req.user.id } },
    "username avatarUrl isOnline lastSeen"
  );
  res.json(users);
});

export default router;
