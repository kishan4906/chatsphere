import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { connectDB } from "./config/db.js";
import { initSocket } from "./sockets/index.js";
import authRoutes from "./routes/auth.js";
import roomRoutes from "./routes/rooms.js";
import messageRoutes from "./routes/messages.js";
import uploadRoutes from "./routes/upload.js";
import notificationRoutes from "./routes/notifications.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("src/uploads"));

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/health", (req, res) => res.json({ ok: true }));

// Socket.io needs to attach to the raw HTTP server (not just the Express
// app) so it can hijack the WebSocket upgrade handshake alongside normal
// HTTP requests on the same port.
const httpServer = createServer(app);
const io = initSocket(httpServer);
app.set("io", io);

const PORT = process.env.PORT || 5001;

connectDB()
  .then(() => httpServer.listen(PORT, () => console.log(`Server (HTTP + WebSocket) listening on :${PORT}`)))
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  });
