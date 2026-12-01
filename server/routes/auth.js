const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");

const router = express.Router();
const cookieName = "boomtech_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
});

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationMs,
  };
}

function clearSessionCookie(res) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function createSession(res, user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.cookie(cookieName, token, cookieOptions());
  return publicUser(user);
}

function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(password) {
  const byteLength = Buffer.byteLength(password, "utf8");
  return byteLength >= 8 && byteLength <= 72;
}

router.post("/signup", authLimiter, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({ message: "Complete all fields to sign up." });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedName || normalizedName.length > 80) {
    return res.status(400).json({ message: "Name must be between 1 and 80 characters." });
  }
  if (!validEmail(normalizedEmail)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (!validPassword(password)) {
    return res.status(400).json({ message: "Password must be 8–72 bytes long." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
    });
    return res.status(201).json({
      message: "Account created successfully. Please log in to continue.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with that email already exists." });
    }
    console.error("Sign-up failed:", error);
    return res.status(500).json({ message: "Unable to create your account right now." });
  }
});

router.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Enter your email and password." });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      "+passwordHash",
    );
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    return res.json({ user: createSession(res, user) });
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
    const user = await User.findById(payload.sub);
    if (!user) {
      clearSessionCookie(res);
      return res.status(401).json({ message: "Your account is no longer available." });
    }
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Session lookup failed:", error);
    return res.status(500).json({ message: "Unable to check your session right now." });
  }
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  return res.json({ message: "Signed out." });
});

module.exports = router;
