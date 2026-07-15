import { Router } from "express";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Local disk storage for simplicity - in production you'd swap this for
// an S3/Cloudinary storage engine without touching any route logic, since
// multer's storage layer is pluggable.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "src/uploads"),
  filename: (req, file, cb) => {
    const unique = crypto.randomBytes(8).toString("hex");
    cb(null, `${Date.now()}-${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB cap
});

router.post("/", requireAuth, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const isImage = req.file.mimetype.startsWith("image/");
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    type: isImage ? "image" : "file",
    originalName: req.file.originalname,
  });
});

export default router;
