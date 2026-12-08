import { Router } from "express";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import Admin from "../models/Admin.js";
import requireAdmin from "../middleware/requireAdmin.js";
import { requireCsrf } from "../middleware/requireAdmin.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait a little and try again." },
});
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};
const csrfCookieOptions = {
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};

function generateCsrfToken() {
  return randomBytes(32).toString("hex");
}

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!username || !password) {
      return res.status(400).json({ message: "Enter your username and password." });
    }

    const admin = await Admin.findOne({ username }).select("+passwordHash");
    const validPassword = admin ? await bcrypt.compare(password, admin.passwordHash) : false;
    if (!admin || !validPassword) {
      return res.status(401).json({ message: "The username or password is not correct." });
    }

    const token = jwt.sign({ sub: admin.id }, process.env.JWT_SECRET, { expiresIn: "8h" });
    const csrfToken = generateCsrfToken();
    res.cookie("admin_session", token, cookieOptions);
    res.cookie("csrf_token", csrfToken, csrfCookieOptions);
    return res.json({ username: admin.username });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAdmin, async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.adminId).select("username");
    if (!admin) {
      res.clearCookie("admin_session", cookieOptions);
      return res.status(401).json({ message: "Administrator account not found." });
    }
    return res.json({ username: admin.username });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("admin_session", cookieOptions);
  res.clearCookie("csrf_token", csrfCookieOptions);
  return res.json({ message: "Signed out." });
});

export default router;
