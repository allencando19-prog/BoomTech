const AuditLog = require("../models/AuditLog");

async function recordAudit(actor, action, resource, target = {}) {
  try {
    await AuditLog.create({
      actorId: actor._id,
      actorName: actor.name,
      actorEmail: actor.email,
      action,
      resource,
      targetId: String(target.id || ""),
      targetName: target.name || "",
    });
  } catch (error) {
    console.error("Audit log write failed:", error);
  }
}

function auditAdminChanges(resource) {
  return (req, res, next) => {
    const action = { POST: "create", PATCH: "update", DELETE: ["game", "build"].includes(resource) ? "trash" : "delete" }[req.method];
    if (action) {
      res.on("finish", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const target = res.locals.auditTarget || {};
          recordAudit(req.admin, action, resource, target);
        }
      });
    }
    next();
  };
}

module.exports = { recordAudit, auditAdminChanges };
