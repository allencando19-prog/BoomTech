const jwt = require("jsonwebtoken");
const User = require("../models/User");

const cookieName = "boomtech_session";

async function requireAdmin(req, res, next) {
  const token = req.cookies[cookieName];
  if (!token) {
    return res.status(401).json({ message: "Administrator access required." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await User.findOne({ _id: payload.sub, role: "admin" });
    if (!admin) {
      return res.status(403).json({ message: "Administrator access required." });
    }
    req.admin = admin;
    return next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Sign in again." });
  }
}

module.exports = requireAdmin;
