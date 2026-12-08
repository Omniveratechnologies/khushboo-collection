
import { Router } from "express";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import Admin from "../models/Admin.js";
import requireAdmin from "../middleware/requireAdmin.js";
import { requireCsrf } from "../middleware/requireAdmin.js";

const router = Router();

// ==========================================
// CONFIGURATION
// ==========================================

const isProduction = process.env.NODE_ENV === "production";

const JWT_SECRET = process.env.JWT_SECRET;

if (isProduction && (!JWT_SECRET || JWT_SECRET.length < 32)) {
  throw new Error("A JWT_SECRET of at least 32 characters is required in production.");
}

const SESSION_DURATION = 8 * 60 * 60 * 1000;

const COOKIE_DOMAIN = isProduction
  ? ".khushboocollection.store"
  : undefined;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message: "Too many sign-in attempts. Please wait a little and try again.",
  },
});

// Admin session cookie
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  domain: COOKIE_DOMAIN,
  path: "/",
  maxAge: SESSION_DURATION,
};

// CSRF cookie - readable by frontend JavaScript
const csrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite: "lax",
  domain: COOKIE_DOMAIN,
  path: "/",
  maxAge: SESSION_DURATION,
};

// Cookie clearing options must match cookie scope.
const clearCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  domain: COOKIE_DOMAIN,
  path: "/",
};

const clearCsrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite: "lax",
  domain: COOKIE_DOMAIN,
  path: "/",
};

function generateCsrfToken() {
  return randomBytes(32).toString("hex");
}

// ==========================================
// ADMIN LOGIN
// POST /api/auth/login
// ==========================================

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const username =
      typeof req.body?.username === "string"
        ? req.body.username.trim()
        : "";

    const password =
      typeof req.body?.password === "string"
        ? req.body.password
        : "";

    if (!username || !password) {
      return res.status(400).json({
        message: "Enter your username and password.",
      });
    }

    const admin = await Admin.findOne({ username })
      .select("+passwordHash");

    const validPassword = admin
      ? await bcrypt.compare(password, admin.passwordHash)
      : false;

    if (!admin || !validPassword) {
      return res.status(401).json({
        message: "The username or password is not correct.",
      });
    }

    if (!JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication is not configured on the server.",
      });
    }

    const token = jwt.sign(
      { sub: admin.id },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    const csrfToken = generateCsrfToken();

    res.cookie("admin_session", token, cookieOptions);
    res.cookie("csrf_token", csrfToken, csrfCookieOptions);

    return res.status(200).json({
      success: true,
      username: admin.username,
    });
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// GET CURRENT ADMIN
// GET /api/auth/me
// ==========================================

router.get("/me", requireAdmin, async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.adminId)
      .select("username");

    if (!admin) {
      res.clearCookie("admin_session", clearCookieOptions);
      res.clearCookie("csrf_token", clearCsrfCookieOptions);

      return res.status(401).json({
        message: "Administrator account not found.",
      });
    }

    return res.status(200).json({
      username: admin.username,
    });
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// ADMIN LOGOUT
// POST /api/auth/logout
// ==========================================

router.post(
  "/logout",
  requireAdmin,
  requireCsrf,
  async (_req, res) => {
    res.clearCookie("admin_session", clearCookieOptions);
    res.clearCookie("csrf_token", clearCsrfCookieOptions);

    return res.status(200).json({
      success: true,
      message: "Signed out.",
    });
  }
);

export default router;
