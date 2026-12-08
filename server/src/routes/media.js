import { Router } from "express";
import { Readable } from "node:stream";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import Media from "../models/Media.js";
import requireAdmin, { requireCsrf } from "../middleware/requireAdmin.js";
import { isCloudinaryConfigured } from "../config/cloudinary.js";

const router = Router();
const validCategories = new Set([
  "hero",
  "festive",
  "sarees",
  "celebration",
  "campaign",
  "craft",
  "showcase",
  "outfits",
  "story-portfolio",
  "story-establishment",
  "story-weaving-network",
]);
const validVideoTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.mimetype) &&
      !validVideoTypes.has(file.mimetype)
    ) {
      return callback(new Error("Choose a JPG, PNG, WebP, MP4, MOV, or WebM file."));
    }
    return callback(null, true);
  },
});
const heroBatchUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Choose a JPG, PNG, or WebP image."));
    }
    return callback(null, true);
  },
});

function uploadToCloudinary(buffer, category, mediaType) {
  const resourceType = mediaType === "video" ? "video" : "image";
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `khushboo-collection/${category}`,
        resource_type: resourceType,
        allowed_formats:
          resourceType === "video"
            ? ["mp4", "mov", "webm"]
            : ["jpg", "jpeg", "png", "webp"],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result.public_id) {
          return reject(new Error("Cloudinary did not return an image URL."));
        }
        return resolve(result);
      },
    );
    Readable.from(buffer).pipe(stream);
  });
}

router.get("/", async (_req, res, next) => {
  try {
    const media = await Media.find()
      .sort({ createdAt: -1, _id: -1 })
      .select("title category mediaType url createdAt");
    return res.json(media);
  } catch (error) {
    return next(error);
  }
});

router.get("/admin", requireAdmin, async (_req, res, next) => {
  try {
    const media = await Media.find().sort({ createdAt: -1, _id: -1 });
    return res.json(media);
  } catch (error) {
    return next(error);
  }
});

async function saveMedia(req, res, next, files, heroBatch = false) {
  const uploaded = [];
  const savedMedia = [];
  let mediaType = "image";
  let category;
  try {
    mediaType = req.body?.mediaType === "video" ? "video" : "image";
    category = mediaType === "video" ? "showcase" : req.body?.category;
    if (heroBatch && (mediaType !== "image" || category !== "hero")) {
      return res.status(400).json({ message: "Choose the Home Hero section for a multiple-image upload." });
    }
    if (
      !validCategories.has(category) ||
      (mediaType === "video" && req.body?.category !== "showcase") ||
      (mediaType === "image" && category === "showcase")
    ) {
      return res.status(400).json({ message: "Choose a valid storefront section." });
    }
    if (!files.length) return res.status(400).json({ message: "Choose a file to upload." });
    if (mediaType === "video" && files.length > 1) {
      return res.status(400).json({ message: "Choose one video at a time." });
    }
    if (mediaType === "image" && category !== "hero" && files.length > 1) {
      return res.status(400).json({ message: "Choose one image at a time for this section." });
    }
    if (mediaType === "video" && !validVideoTypes.has(files[0].mimetype)) {
      return res.status(400).json({ message: "Choose an MP4, MOV, or WebM video." });
    }
    if (mediaType === "image" && files.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))) {
      return res.status(400).json({ message: "Choose a JPG, PNG, or WebP image." });
    }
    if (mediaType === "image" && files.some((file) => file.size > 10 * 1024 * 1024)) {
      return res.status(400).json({ message: "Image files must be 10 MB or smaller." });
    }
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        message: "Cloudinary credentials are incomplete. Set CLOUDINARY_API_SECRET in .env to your real API secret.",
      });
    }

    for (const file of files) {
      uploaded.push(await uploadToCloudinary(file.buffer, category, mediaType));
    }
    for (const result of uploaded) {
      savedMedia.push(await Media.create({
        title: typeof req.body.title === "string" ? req.body.title.trim().slice(0, 100) : "",
        category,
        mediaType,
        url: cloudinary.url(result.public_id, {
          secure: true,
          fetch_format: "auto",
          quality: "auto",
          resource_type: mediaType === "video" ? "video" : "image",
        }),
        publicId: result.public_id,
        uploadedBy: req.adminId,
      }));
    }
    return res.status(201).json(savedMedia.length === 1 ? savedMedia[0] : savedMedia);
  } catch (error) {
    if (savedMedia.length) {
      try {
        await Media.deleteMany({ _id: { $in: savedMedia.map((media) => media._id) } });
      } catch (cleanupError) {
        console.error("Could not remove media records after the upload failed:", cleanupError.message);
      }
    }
    await Promise.all(uploaded.map(async (result) => {
      try {
        await cloudinary.uploader.destroy(result.public_id, {
          resource_type: mediaType === "video" ? "video" : "image",
        });
      } catch (cleanupError) {
        console.error("Could not remove an image after its metadata save failed:", cleanupError.message);
      }
    }));
    if (uploaded.length) {
      console.error("Media upload batch failed:", error.message);
    }
    const cloudinaryStatus = Number(error.http_code || error.statusCode);
    if (cloudinaryStatus === 401) {
      return res.status(502).json({
        message: "Cloudinary rejected the upload credentials. Check the API key, API secret, and cloud name in .env.",
      });
    }
    if (cloudinaryStatus) {
      console.error(`Cloudinary ${mediaType} upload failed (${cloudinaryStatus}):`, error.message);
      if (cloudinaryStatus === 413 || /file.{0,20}size|too large/i.test(error.message || "")) {
        return res.status(413).json({
          message: "The upload service rejected this file as too large. Images must be 10 MB or smaller, and videos must be 100 MB or smaller.",
        });
      }
      if (cloudinaryStatus === 400) {
        return res.status(400).json({
          message: `Cloudinary could not process this ${mediaType}. Confirm the file is a valid supported format and try another export.`,
        });
      }
      if (cloudinaryStatus === 420 || cloudinaryStatus === 429 || cloudinaryStatus >= 500) {
        return res.status(502).json({
          message: "Cloudinary is temporarily unavailable. Please wait a moment and try the upload again.",
        });
      }
      return res.status(502).json({
        message: "Cloudinary rejected this upload. Check the file format and size, then try again.",
      });
    }
    if (["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "EPIPE"].includes(error.code)) {
      console.error(`Cloudinary ${mediaType} upload connection failed:`, error.message);
      return res.status(502).json({
        message: "The connection to Cloudinary was interrupted. Check your internet connection and try again.",
      });
    }
    return next(error);
  }
}

router.post("/", requireAdmin, requireCsrf, upload.single("media"), (req, res, next) =>
  saveMedia(req, res, next, req.file ? [req.file] : []),
);
router.post("/hero-batch", requireAdmin, requireCsrf, heroBatchUpload.array("media", 8), (req, res, next) =>
  saveMedia(req, res, next, req.files || [], true),
);

router.delete("/:id", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) return res.status(404).json({ message: "Media not found." });
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        message: "Cloudinary credentials are incomplete. Set CLOUDINARY_API_SECRET in .env to your real API secret.",
      });
    }
    await cloudinary.uploader.destroy(media.publicId, {
      resource_type: media.mediaType === "video" ? "video" : "image",
    });
    await media.deleteOne();
    return res.json({ message: "Media removed." });
  } catch (error) {
    if (error.http_code === 401) {
      return res.status(502).json({
        message: "Cloudinary rejected the delete credentials. Check the API key, API secret, and cloud name in .env.",
      });
    }
    return next(error);
  }
});

export default router;
