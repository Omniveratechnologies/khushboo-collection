import { Router } from "express";
import { Readable } from "node:stream";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import Product from "../models/Product.js";
import requireAdmin, { requireCsrf } from "../middleware/requireAdmin.js";
import { isCloudinaryConfigured } from "../config/cloudinary.js";

const router = Router();
const validCategories = new Set(["festive", "sarees", "celebration"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Choose a JPG, PNG, or WebP product image."));
    }
    return callback(null, true);
  },
});

function uploadProductImage(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "khushboo-collection/products",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result.public_id) {
          return reject(new Error("Cloudinary did not return a product image URL."));
        }
        return resolve(result);
      },
    );
    Readable.from(buffer).pipe(stream);
  });
}

async function uploadProductImages(files) {
  const results = await Promise.allSettled(files.map(async (file) => {
    const uploaded = await uploadProductImage(file.buffer);
    return {
      url: cloudinary.url(uploaded.public_id, {
        secure: true,
        fetch_format: "auto",
        quality: "auto",
        width: 1200,
        crop: "limit",
      }),
      publicId: uploaded.public_id,
    };
  }));
  const images = results.filter((result) => result.status === "fulfilled").map((result) => result.value);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) {
    await Promise.allSettled(images.map((image) => cloudinary.uploader.destroy(image.publicId)));
    throw failure.reason;
  }
  return images;
}

function validatedProductFields(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category : "";
  const price = Number(body.price);
  const stock = Number(body.stock);
  if (!name || name.length > 120 || description.length > 2000 || !validCategories.has(category)) {
    return null;
  }
  if (!Number.isFinite(price) || price <= 0 || price > 10000000) return null;
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return null;
  return {
    name,
    description,
    category,
    priceInPaise: Math.round(price * 100),
    stock,
  };
}

router.get("/", async (_req, res, next) => {
  try {
    const products = await Product.find({ active: true }).sort({ createdAt: -1 });
    return res.json(products);
  } catch (error) {
    return next(error);
  }
});

router.get("/admin", requireAdmin, async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    return res.json(products);
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireAdmin, requireCsrf, upload.array("images", 8), async (req, res, next) => {
  let uploadedImages = [];
  try {
    const fields = validatedProductFields(req.body || {});
    if (!fields) return res.status(400).json({ message: "Enter a valid product name, collection, price, and stock quantity." });
    if (!req.files?.length) return res.status(400).json({ message: "Choose at least one product image." });
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ message: "Product image uploads need valid Cloudinary credentials." });
    }

    uploadedImages = await uploadProductImages(req.files);
    const [mainImage] = uploadedImages;
    const product = await Product.create({
      ...fields,
      imageUrl: mainImage.url,
      imagePublicId: mainImage.publicId,
      images: uploadedImages,
    });
    return res.status(201).json(product);
  } catch (error) {
    if (uploadedImages.length) {
      const cleanup = await Promise.allSettled(
        uploadedImages.map((image) => cloudinary.uploader.destroy(image.publicId)),
      );
      cleanup.filter((result) => result.status === "rejected").forEach((result) => {
        console.error("Could not remove a product image after its metadata save failed:", result.reason.message);
      });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: "This product image is already in the catalog. Choose another image and try again." });
    }
    const cloudinaryStatus = Number(error.http_code || error.statusCode);
    if (cloudinaryStatus === 401) {
      console.error("Cloudinary rejected a product upload. Check the server-side API key, secret, and cloud name.");
      return res.status(502).json({
        message: "Cloudinary rejected the product image upload. Check the Cloudinary credentials configured on the server.",
      });
    }
    if (cloudinaryStatus === 413 || /file.{0,20}size|too large/i.test(error.message || "")) {
      return res.status(413).json({ message: "The upload service rejected this image as too large. Product images must be 10 MB or smaller." });
    }
    if (cloudinaryStatus === 400) {
      return res.status(400).json({
        message: "Cloudinary could not process this product image. Try a valid JPG, PNG, or WebP file.",
      });
    }
    if (cloudinaryStatus) {
      console.error(`Cloudinary product image upload failed (${cloudinaryStatus}):`, error.message);
      return res.status(502).json({
        message: "The product image service could not complete the upload. Please try again.",
      });
    }
    if (["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "EPIPE"].includes(error.code)) {
      console.error("Cloudinary product upload connection failed:", error.message);
      return res.status(502).json({
        message: "The connection to the product image service was interrupted. Check your connection and try again.",
      });
    }
    return next(error);
  }
});

router.post("/:id/images", requireAdmin, requireCsrf, upload.array("images", 8), async (req, res, next) => {
  let uploadedImages = [];
  try {
    if (!req.files?.length) return res.status(400).json({ message: "Choose at least one product image." });
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ message: "Product image uploads need valid Cloudinary credentials." });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    uploadedImages = await uploadProductImages(req.files);
    if (!product.images.length) {
      product.images.push({ url: product.imageUrl, publicId: product.imagePublicId });
    }
    product.images.push(...uploadedImages);
    if (!product.imageUrl && uploadedImages[0]) {
      product.imageUrl = uploadedImages[0].url;
      product.imagePublicId = uploadedImages[0].publicId;
    }
    await product.save();
    return res.status(201).json(product);
  } catch (error) {
    if (uploadedImages.length) {
      const cleanup = await Promise.allSettled(
        uploadedImages.map((image) => cloudinary.uploader.destroy(image.publicId)),
      );
      cleanup.filter((result) => result.status === "rejected").forEach((result) => {
        console.error("Could not clean up an additional product image:", result.reason.message);
      });
    }
    return next(error);
  }
});

router.delete("/:id/images/:imageId", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    const image = product.images.id(req.params.imageId);
    if (!image) return res.status(404).json({ message: "Product image not found." });
    if (product.images.length <= 1) {
      return res.status(409).json({ message: "A product must have at least one image." });
    }
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ message: "Product image removal needs valid Cloudinary credentials." });
    }
    await cloudinary.uploader.destroy(image.publicId);
    image.deleteOne();
    const mainImage = product.images[0];
    product.imageUrl = mainImage.url;
    product.imagePublicId = mainImage.publicId;
    await product.save();
    return res.json(product);
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    product.active = false;
    await product.save();
    return res.json(product);
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const stock = Number(req.body?.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return res.status(400).json({ message: "Enter a valid stock quantity." });
    }
    const update = { stock };
    if (typeof req.body?.active === "boolean") update.active = req.body.active;
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    return res.json(product);
  } catch (error) {
    return next(error);
  }
});

export default router;
