require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const gameRoutes = require("./routes/games");
const adminGameRoutes = require("./routes/adminGames");
const adminBuildRoutes = require("./routes/adminBuilds");
const adminUserRoutes = require("./routes/adminUsers");
const adminPlayRoutes = require("./routes/adminPlays");
const adminAuditLogRoutes = require("./routes/adminAuditLogs");
const { uploadDirectory } = require("./config/uploads");
const requireAdmin = require("./middleware/requireAdmin");
const { auditAdminChanges } = require("./utils/audit");

const app = express();
app.set("trust proxy", 1);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.get("/", (req, res) => res.send("API running"));
app.use("/api/auth", authRoutes);
app.use("/api/games", gameRoutes);
app.use("/api/uploads", express.static(uploadDirectory, {
  setHeaders(res, filePath) {
    if (!filePath.endsWith(".br")) return;
    res.setHeader("Content-Encoding", "br");
    if (filePath.endsWith(".wasm.br")) res.setHeader("Content-Type", "application/wasm");
    else if (filePath.endsWith(".js.br")) res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    else res.setHeader("Content-Type", "application/octet-stream");
  },
}));
app.use("/api/admin/games", requireAdmin, auditAdminChanges("game"), adminGameRoutes);
app.use("/api/admin/builds", requireAdmin, auditAdminChanges("build"), adminBuildRoutes);
app.use("/api/admin/users", requireAdmin, auditAdminChanges("user"), adminUserRoutes);
app.use("/api/admin/plays", requireAdmin, auditAdminChanges("play"), adminPlayRoutes);
app.use("/api/admin/recycle-bin", requireAdmin, require("./routes/recycleBin"));
app.use("/api/admin/audit-logs", requireAdmin, adminAuditLogRoutes);

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be set in the server environment.");
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set to at least 32 characters in the server environment.");
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    require("./utils/recycleBin").startRecycleBinCleanup();
    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`),
    );
  })
  .catch((err) => {
    console.error("Connection error:", err);
    process.exitCode = 1;
  });
