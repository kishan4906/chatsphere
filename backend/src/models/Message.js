import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, default: "" }, // can be empty if it's attachment-only
    attachment: {
      url: String,
      type: { type: String, enum: ["image", "file"] },
      originalName: String,
    },
    // Read receipts: list of user IDs who have seen this message. Checked
    // against room.members.length on the frontend to render single vs
    // double checkmarks, WhatsApp-style.
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

export default mongoose.model("Message", messageSchema);
