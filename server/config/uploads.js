const fs = require("node:fs");
const path = require("node:path");

const uploadDirectory = path.resolve(
  process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads"),
);
fs.mkdirSync(uploadDirectory, { recursive: true });

function uploadUrl(filePath) {
  const relative = path.relative(uploadDirectory, filePath);
  return `/api/uploads/${relative.split(path.sep).map(encodeURIComponent).join("/")}`;
}

function storedPath(url) {
  const prefix = "/api/uploads/";
  if (!url?.startsWith(prefix)) return null;
  const relative = url.slice(prefix.length).split("/").map(decodeURIComponent).join(path.sep);
  const resolved = path.resolve(uploadDirectory, relative);
  return resolved.startsWith(`${uploadDirectory}${path.sep}`) ? resolved : null;
}

function removeStoredFile(url) {
  const filePath = storedPath(url);
  if (!filePath || !fs.existsSync(filePath)) return;
  fs.rmSync(filePath);
  const parent = path.dirname(filePath);
  if (parent !== uploadDirectory && fs.existsSync(parent) && fs.readdirSync(parent).length === 0) {
    fs.rmdirSync(parent);
  }
}

module.exports = { removeStoredFile, uploadDirectory, uploadUrl };
