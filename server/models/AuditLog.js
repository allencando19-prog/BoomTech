const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, required: true },
  actorName: { type: String, required: true },
  actorEmail: { type: String, required: true },
  action: { type: String, enum: ["login", "logout", "create", "update", "delete", "restore", "purge", "trash"], required: true },
  resource: { type: String, enum: ["session", "game", "build", "user", "play"], required: true },
  targetId: { type: String, default: "" },
  targetName: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model("AuditLog", auditLogSchema);
