import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    // "group" = named multi-member room, "dm" = exactly 2 members, no name
    type: { type: String, enum: ["group", "dm"], required: true },
    name: { type: String }, // only used for group rooms
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // For DMs only: a deterministic key built from the two sorted user IDs
    // (e.g. "507f...:6512..."). This lets us look up "does a DM room
    // between these two users already exist?" with a single indexed query
    // instead of scanning all rooms and checking membership arrays.
    dmKey: { type: String, unique: true, sparse: true },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

roomSchema.statics.buildDmKey = function (userIdA, userIdB) {
  return [userIdA.toString(), userIdB.toString()].sort().join(":");
};

export default mongoose.model("Room", roomSchema);
