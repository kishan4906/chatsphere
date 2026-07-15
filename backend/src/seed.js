// Run with: node src/seed.js
// Creates two test users so you have someone to DM/group-chat with
// without needing two browser sessions to register manually first.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";

await connectDB();

const users = [
  { username: "alice", email: "alice@chat.local", password: "password123" },
  { username: "bob", email: "bob@chat.local", password: "password123" },
];

for (const u of users) {
  const exists = await User.findOne({ email: u.email });
  if (!exists) {
    await User.create({
      username: u.username,
      email: u.email,
      passwordHash: await bcrypt.hash(u.password, 10),
    });
    console.log(`Created ${u.username}: ${u.email} / ${u.password}`);
  }
}

console.log("Seed complete. Log in as one user in a normal window and the other in an incognito window to test DMs.");
process.exit(0);
