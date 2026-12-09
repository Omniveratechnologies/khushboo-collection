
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

import {
  configureCloudinary,
  isCloudinaryConfigured,
} from "./config/cloudinary.js";

// ==========================================
// INITIAL CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local environment variables.
// On Render, configure environment variables
// through the Render dashboard.
dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const app = express();

const port = Number(process.env.PORT) || 5051;

let server;

// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

function validateEnvironment() {
  const required = [
    "MONGODB_URI",
    "JWT_SECRET",
    "ADMIN_USERNAME",
    "ADMIN_PASSWORD",
  ];

  const missing = required.filter(
    (name) => !process.env[name]
  );

  if (
    process.env.NODE_ENV === "production" &&
    !process.env.CLIENT_ORIGIN
  ) {
    missing.push("CLIENT_ORIGIN");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}`
    );
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error(
      "JWT_SECRET must be at least 32 characters long."
    );
  }
}

// ==========================================
// ADMIN INITIALIZATION
// ==========================================

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME.trim();

  const existing = await Admin.findOne({ username });

  if (existing) {
    console.info(
      "Existing administrator account found."
    );
    return;
  }

  const passwordHash = await bcrypt.hash(
    process.env.ADMIN_PASSWORD,
    12
  );

  await Admin.create({
    username,
    passwordHash,
  });

  console.info(
    "Initial administrator account created in MongoDB."
  );
}

// ==========================================
// APPLICATION CONFIGURATION
// ==========================================

function configureApp() {
  const isProduction =
    process.env.NODE_ENV === "production";

  // ========================================
  // CORS CONFIGURATION
  // ========================================

  const configuredOrigins = (
    process.env.CLIENT_ORIGIN ||
    "http://localhost:5173"
  )
    .split(",")
    .map((origin) =>
      origin.trim().replace(/\/+$/, "")
    )
    .filter(Boolean);

  const allowedOrigins = new Set(configuredOrigins);

  if (!isProduction) {
    allowedOrigins.add("http://localhost:5173");
  }

  // ========================================
  // BASIC SECURITY AND PERFORMANCE
  // ========================================

  app.disable("x-powered-by");

  app.use(compression());

  app.use(
    morgan(isProduction ? "combined" : "dev")
  );

  // ========================================
  // HELMET SECURITY
  // ========================================

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],

          baseUri: ["'self'"],

          fontSrc: [
            "'self'",
            "https://fonts.gstatic.com",
            "data:",
          ],

          formAction: [
            "'self'",
            "https://test.payu.in",
            "https://secure.payu.in",
          ],

          frameAncestors: ["'none'"],

          imgSrc: [
            "'self'",
            "data:",
            "https://images.unsplash.com",
            "https://res.cloudinary.com",
          ],

          objectSrc: ["'none'"],

          scriptSrc: ["'self'"],

          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],

          ...(isProduction
            ? { upgradeInsecureRequests: [] }
            : {}),
        },
      },

      crossOriginEmbedderPolicy: false,

      hsts: isProduction
        ? {
            maxAge: 31536000,
            includeSubDomains: true,
            preload: true,
          }
        : {
            maxAge: 0,
          },
    })
  );

  // ========================================
  // CORS WITH CREDENTIALS
  // ========================================

  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server requests
        // and health-check requests.
        if (!origin) {
          return callback(null, true);
        }

        const normalizedOrigin =
          origin.replace(/\/+$/, "");

        if (allowedOrigins.has(normalizedOrigin)) {
          return callback(null, true);
        }

        console.error(
          "CORS blocked request from:",
          origin
        );

        return callback(
          new Error("Origin not allowed by CORS.")
        );
      },

      credentials: true,

      methods: [
        "GET",
        "HEAD",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
      ],

      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-CSRF-Token",
      ],

      optionsSuccessStatus: 204,
    })
  );

  // ========================================
  // BODY PARSING AND COOKIES
  // ========================================

  app.use(
    express.json({
      limit: "20kb",
    })
  );

  app.use(
    express.urlencoded({
      extended: false,
      limit: "20kb",
    })
  );

  app.use(cookieParser());

  // ========================================
  // BACKEND ROOT ROUTE
  // ========================================

  // Frontend is hosted separately.
  // Backend serves API endpoints only.

  app.get("/", (_req, res) => {
    return res.status(200).json({
      success: true,
      message:
        "Khushboo Collection API is running.",
      status: "online",
    });
  });

  // ========================================
  // HEALTH CHECK
  // ========================================

  app.get("/api/health", (_req, res) => {
    const dbReady =
      mongoose.connection.readyState === 1;

    const cloudinaryReady =
      isCloudinaryConfigured();

    if (!dbReady) {
      return res.status(503).json({
        status: "degraded",
        database: "disconnected",
        cloudinaryConfigured: cloudinaryReady,
      });
    }

    return res.status(200).json({
      status: "ok",
      database: "connected",
      cloudinaryConfigured: cloudinaryReady,
    });
  });

  // ========================================
  // API ROUTES
  // ========================================

  app.use("/api/auth", authRoutes);

  app.use("/api/media", mediaRoutes);

  app.use("/api/products", productRoutes);

  app.use("/api/orders", orderRoutes);

  app.use("/api/leads", leadRoutes);

  // ========================================
  // API NOT FOUND HANDLER
  // ========================================

  // No frontend static files or SPA fallback.
  // Frontend is deployed independently.

  app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
      return res.status(404).json({
        success: false,
        message: "API route not found.",
      });
    }

    return res.status(404).json({
      success: false,
      message: "Route not found.",
    });
  });

  // ========================================
  // GLOBAL ERROR HANDLER
  // ========================================

  app.use((error, req, res, _next) => {
    if (res.headersSent) {
      return;
    }

    if (
      error instanceof mongoose.Error.ValidationError
    ) {
      return res.status(400).json({
        message:
          "The submitted details are invalid.",
      });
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

      return res.status(400).json({
        message,
      });
    }

    const allowedUploadErrors = [
      "Choose a JPG, PNG, or WebP image.",
      "Choose a JPG, PNG, or WebP product image.",
      "Product images must be 10 MB or smaller.",
      "Choose an MP4, MOV, or WebM video.",
      "Image files must be 10 MB or smaller.",
      "Choose a JPG, PNG, WebP, MP4, MOV, or WebM file.",
    ];

    if (allowedUploadErrors.includes(error.message)) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Request failed:", {
      method: req.method,
      path: req.path,
      message: error.message,
      stack: error.stack,
    });

    // Handle rejected CORS origins explicitly.

    if (
      error.message.startsWith(
        "Origin not allowed by CORS"
      )
    ) {
      return res.status(403).json({
        message:
          "Request origin is not allowed.",
      });
    }

    return res.status(500).json({
      message:
        "Something went wrong. Please try again.",
    });
  });
}

// ==========================================
// EXPORT APPLICATION
// ==========================================

export { app };

// ==========================================
// START SERVER
// ==========================================

async function start() {
  validateEnvironment();

  // ========================================
  // CLOUDINARY CONFIGURATION
  // ========================================

  configureCloudinary({
    url: process.env.CLOUDINARY_URL,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  });

  if (!isCloudinaryConfigured()) {
    console.warn(
      "Cloudinary uploads are disabled until valid credentials are configured."
    );
  }

  // ========================================
  // MONGODB CONNECTION
  // ========================================

  await mongoose.connect(
    process.env.MONGODB_URI,
    {
      serverSelectionTimeoutMS: 10000,
      tls: true,
      tlsCAFile:
        process.env.MONGODB_TLS_CA_FILE || undefined,
      tlsInsecure:
        process.env.MONGODB_TLS_INSECURE === "true",
      maxPoolSize: 10,
      minPoolSize: 2,
      dbName:
        process.env.MONGODB_DB_NAME || undefined,
    }
  );

  console.info(
    "MongoDB connected successfully."
  );

  // ========================================
  // ADMIN INITIALIZATION
  // ========================================

  await seedAdmin();

  // ========================================
  // CONFIGURE EXPRESS
  // ========================================

  configureApp();

  // ========================================
  // START HTTP SERVER
  // ========================================

  server = app.listen(port, () => {
    console.info(
      `Khushboo Collection server listening on port ${port}.`
    );

    console.info(
      `Allowed frontend origins: ${
        process.env.CLIENT_ORIGIN || "localhost"
      }`
    );
  });
}

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

function shutdown(signal) {
  console.info(
    `Received ${signal}. Shutting down gracefully...`
  );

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
    console.warn(
      "Forced exit after graceful shutdown timeout."
    );

    process.exit(1);
  }, 10000);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("SIGINT", () => shutdown("SIGINT"));

// ==========================================
// START ONLY WHEN EXECUTED DIRECTLY
// ==========================================

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === __filename
) {
  start().catch((error) => {
    console.error(
      "Server startup failed:",
      error
    );

    process.exitCode = 1;
  });
}
