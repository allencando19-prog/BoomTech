const express = require("express");
const AuditLog = require("../models/AuditLog");

const router = express.Router();
const pageSize = 20;

router.get("/", async (req, res) => {
  const page = Number(req.query.page || 1);
  if (!Number.isSafeInteger(page) || page < 1) {
    return res.status(400).json({ message: "Enter a valid page number." });
  }
  try {
    const [total, logs] = await Promise.all([
      AuditLog.countDocuments(),
      AuditLog.find().sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    ]);
    return res.json({ logs, page, pages: Math.max(1, Math.ceil(total / pageSize)), total });
  } catch (error) {
    console.error("Audit log listing failed:", error);
    return res.status(500).json({ message: "Unable to load audit logs right now." });
  }
});

module.exports = router;
