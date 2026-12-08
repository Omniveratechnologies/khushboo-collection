import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Admin from "./models/Admin.js";
import authRoutes from "./routes/auth.js";
import mediaRoutes from "./routes/media.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import leadRoutes from "./routes/leads.js";
import { configureCloudinary, isCloudinaryConfigured } from "./config/cloudinary.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const app = express();
const port = Number(process.env.PORT) || 5051;
let server;

function validateEnvironment() {
  const required = ["MONGODB_URI", "JWT_SECRET", "ADMIN_USERNAME", "ADMIN_PASSWORD"];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }
}

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME.trim();
  const existing = await Admin.findOne({ username });
  if (existing) return;
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await Admin.create({ username, passwordHash });
  console.info("Initial administrator account created in MongoDB.");
}

function configureApp() {
  const isProduction = process.env.NODE_ENV === "production";
  const configuredOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const allowedOrigins = new Set(configuredOrigins);
  if (!isProduction) allowedOrigins.add("http://localhost:5173");

  app.disable("x-powered-by");
  app.use(compression());
  app.use(morgan(isProduction ? "combined" : "dev"));

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          formAction: ["'self'", "https://test.payu.in", "https://secure.payu.in"],
          frameAncestors: ["'none'"],
          imgSrc: ["'self'", "data:", "https://images.unsplash.com", "https://res.cloudinary.com"],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          ...(isProduction ? { upgradeInsecureRequests: [] } : {}),
        },
      },
      crossOriginEmbedderPolicy: false,
      hsts: isProduction
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : { maxAge: 0 },
    }),
  );
  app.use(cors({
    origin(origin, callback) {
      // Requests without an Origin header (health checks/server-to-server) are allowed.
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
    optionsSuccessStatus: 204,
  }));
  app.use(express.json({ limit: "20kb" }));
  app.use(express.urlencoded({ extended: false, limit: "20kb" }));
  app.use(cookieParser());

  app.get("/api/health", async (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    const cloudinaryReady = isCloudinaryConfigured();
    if (!dbReady) {
      return res.status(503).json({
        status: "degraded",
        database: "disconnected",
        cloudinaryConfigured: cloudinaryReady,
      });
    }
    return res.json({
      status: "ok",
      database: "connected",
      cloudinaryConfigured: cloudinaryReady,
    });
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/media", mediaRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/leads", leadRoutes);

  const clientDist = path.resolve(__dirname, "../../client/dist");
  app.use(express.static(clientDist));
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      return res.status(404).json({ message: "API route not found." });
    }
    return res.sendFile(path.join(clientDist, "index.html"), (error) => {
      if (error) next();
    });
  });
  app.use((error, req, res, _next) => {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: "The submitted details are invalid." });
    }
    if (error.name === "MulterError") {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? req.path.startsWith("/api/products")
            ? "Product images must be 10 MB or smaller."
            : req.path === "/api/media/hero-batch"
              ? "Hero images must be 10 MB or smaller."
              : "Files must be 100 MB or smaller."
          : req.path.startsWith("/api/products")
            ? "Choose up to eight images at a time."
            : req.path === "/api/media/hero-batch"
              ? "Choose up to eight images at a time."
              : "Only one file can be uploaded at a time.";
      return res.status(400).json({ message });
    }
    if (
      error.message === "Choose a JPG, PNG, or WebP image." ||
      error.message === "Choose a JPG, PNG, or WebP product image." ||
      error.message === "Product images must be 10 MB or smaller." ||
      error.message === "Choose an MP4, MOV, or WebM video." ||
      error.message === "Image files must be 10 MB or smaller."
    ) {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === "Choose a JPG, PNG, WebP, MP4, MOV, or WebM file.") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Request failed:", error.message);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  });
}

export { app };

async function start() {
  validateEnvironment();
  configureCloudinary({
    url: process.env.CLOUDINARY_URL,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  });
  if (!isCloudinaryConfigured()) {
    console.warn("Cloudinary uploads are disabled until valid Cloudinary credentials are set in .env.");
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    tls: true,
    tlsCAFile: process.env.MONGODB_TLS_CA_FILE || undefined,
    tlsInsecure: process.env.MONGODB_TLS_INSECURE === "true",
    maxPoolSize: 10,
    minPoolSize: 2,
    dbName: process.env.MONGODB_DB_NAME || undefined,
  });
  await seedAdmin();
  configureApp();
  server = app.listen(port, () =>
    console.info(`Khushboo Collection server listening on port ${port}.`),
  );
}

function shutdown(signal) {
  console.info(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      console.info("HTTP server closed.");
    });
  }
  mongoose.connection.close(false, () => {
    console.info("MongoDB connection closed.");
    process.exit(0);
  });
  setTimeout(() => {
    console.warn("Forced exit after graceful shutdown timeout.");
    process.exit(1);
  }, 10000);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Only start the server when run directly, not when imported for testing
if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  });
}
