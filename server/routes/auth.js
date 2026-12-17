const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const { recordAudit } = require("../utils/audit");

const router = express.Router();
const cookieName = "boomtech_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
});

function clearSessionCookie(res) {
  res.clearCookie(cookieName, sessionCookieOptions);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function createSession(res, user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.cookie(cookieName, token, {
    ...sessionCookieOptions,
    maxAge: sessionDurationMs,
  });
  return publicUser(user);
}

const areStrings = (...values) => values.every((value) => typeof value === "string");

router.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!areStrings(email, password)) {
    return res.status(400).json({ message: "Enter your email and password." });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "admin",
    }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    const sessionUser = createSession(res, user);
    await recordAudit(user, "login", "session");
    return res.json({ user: sessionUser });
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).json({ message: "Unable to sign in right now." });
  }
});

router.get("/me", async (req, res) => {
  const token = req.cookies[cookieName];
  if (!token) {
    return res.status(401).json({ message: "Sign in to continue." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    clearSessionCookie(res);
    return res.status(401).json({ message: "Your session has expired. Sign in again." });
  }

  try {
    const user = await User.findOne({ _id: payload.sub, role: "admin" });
    if (!user) {
      clearSessionCookie(res);
      return res.status(401).json({ message: "Administrator access required." });
    }
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Session lookup failed:", error);
    return res.status(500).json({ message: "Unable to check your session right now." });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const payload = jwt.verify(req.cookies[cookieName], process.env.JWT_SECRET);
    const user = await User.findOne({ _id: payload.sub, role: "admin" });
    if (user) await recordAudit(user, "logout", "session");
  } catch {
    // Expired sessions still need their cookie cleared.
  }
  clearSessionCookie(res);
  return res.json({ message: "Signed out." });
});

module.exports = router;
