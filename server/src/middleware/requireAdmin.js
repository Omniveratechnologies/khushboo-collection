import jwt from "jsonwebtoken";

export default function requireAdmin(req, res, next) {
  const token = req.cookies?.admin_session;
  if (!token) return res.status(401).json({ message: "Please sign in to continue." });

  try {
    const session = jwt.verify(token, process.env.JWT_SECRET);
    req.adminId = session.sub;
    return next();
  } catch {
    res.clearCookie("admin_session", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
}

export function requireCsrf(req, res, next) {
  const token = req.headers["x-csrf-token"] || req.body?.csrfToken;
  const cookieToken = req.cookies?.csrf_token;
  if (cookieToken && (!token || token !== cookieToken)) {
    return res.status(403).json({ message: "CSRF token validation failed. Please refresh and try again." });
  }
  return next();
}
