import { Router } from "express";
import rateLimit from "express-rate-limit";
import Lead from "../models/Lead.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = Router();
const leadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many inquiries. Please wait a little and try again." },
});

router.post("/", leadLimiter, async (req, res, next) => {
  const body = req.body || {};
  const lead = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
    phone: typeof body.phone === "string" ? body.phone.trim() : "",
    requirement: typeof body.requirement === "string" ? body.requirement.trim() : "",
  };
  if (
    !lead.name ||
    lead.name.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) ||
    lead.email.length > 254 ||
    !/^[+\d][\d\s()-]{7,19}$/.test(lead.phone) ||
    !lead.requirement ||
    lead.requirement.length > 2000
  ) {
    return res.status(400).json({ message: "Enter a valid name, email, phone number, and inquiry." });
  }

  try {
    await Lead.create(lead);
    return res.status(201).json({ message: "Thank you. Your inquiry has been sent." });
  } catch (error) {
    return next(error);
  }
});

router.get("/admin", requireAdmin, async (_req, res, next) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1, _id: -1 });
    return res.json(leads);
  } catch (error) {
    return next(error);
  }
});

export default router;
