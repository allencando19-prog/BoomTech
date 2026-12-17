const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const router = express.Router();

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(password) {
  const length = Buffer.byteLength(password, "utf8");
  return length >= 8 && length <= 72;
}

router.get("/", async (_req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({ users: users.map(publicUser) });
  } catch (error) {
    console.error("User listing failed:", error);
    return res.status(500).json({ message: "Unable to load users right now." });
  }
});

router.post("/", async (req, res) => {
  const { name, email, password, role = "guest" } = req.body || {};
  if (![name, email, password, role].every((value) => typeof value === "string")) {
    return res.status(400).json({ message: "Complete all user fields." });
  }
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedName || normalizedName.length > 80 || !validEmail(normalizedEmail)) {
    return res.status(400).json({ message: "Enter a valid name and email address." });
  }
  if (!validPassword(password)) {
    return res.status(400).json({ message: "Password must be 8–72 bytes long." });
  }

  try {
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      role,
      passwordHash: await bcrypt.hash(password, 12),
    });
    res.locals.auditTarget = { id: user.id, name: user.name };
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A user with that email already exists." });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the user details and try again." });
    }
    console.error("User creation failed:", error);
    return res.status(500).json({ message: "Unable to create the user right now." });
  }
});

router.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "User not found." });
  }
  const data = {};
  if (typeof req.body?.name === "string") data.name = req.body.name.trim();
  if (typeof req.body?.email === "string") data.email = req.body.email.trim().toLowerCase();
  if (typeof req.body?.role === "string") data.role = req.body.role;
  if (req.body?.password) {
    if (typeof req.body.password !== "string" || !validPassword(req.body.password)) {
      return res.status(400).json({ message: "Password must be 8–72 bytes long." });
    }
    data.passwordHash = await bcrypt.hash(req.body.password, 12);
  }
  if (data.email && !validEmail(data.email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (req.params.id === req.admin.id && data.role && data.role !== "admin") {
    return res.status(400).json({ message: "You cannot remove your own administrator role." });
  }

  try {
    const user = await User.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!user) return res.status(404).json({ message: "User not found." });
    res.locals.auditTarget = { id: user.id, name: user.name };
    return res.json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A user with that email already exists." });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the user details and try again." });
    }
    console.error("User update failed:", error);
    return res.status(500).json({ message: "Unable to update the user right now." });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "User not found." });
  }
  if (req.params.id === req.admin.id) {
    return res.status(400).json({ message: "You cannot delete your own account." });
  }
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    res.locals.auditTarget = { id: user.id, name: user.name };
    return res.json({ message: "User deleted." });
  } catch (error) {
    console.error("User deletion failed:", error);
    return res.status(500).json({ message: "Unable to delete the user right now." });
  }
});

module.exports = router;
