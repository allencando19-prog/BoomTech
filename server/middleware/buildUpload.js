const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
const { uploadDirectory } = require("../config/uploads");

const fieldFiles = {
  dataFile: { suffix: ".data", storedName: "build.data" },
  wasmFile: { suffix: ".wasm", storedName: "build.wasm" },
  frameworkFile: { suffix: ".framework.js", storedName: "build.framework.js" },
  loaderFile: { suffix: ".loader.js", storedName: "build.loader.js" },
};

const storage = multer.diskStorage({
  destination: (req, _file, callback) => {
    req.buildUploadId ||= crypto.randomUUID();
    const directory = path.join(uploadDirectory, "builds", req.buildUploadId);
    fs.mkdirSync(directory, { recursive: true });
    callback(null, directory);
  },
  filename: (_req, file, callback) => callback(null, fieldFiles[file.fieldname].storedName),
});

const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_BUILD_FILE_MB || 1024) * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const expected = fieldFiles[file.fieldname];
    const valid = expected && file.originalname.toLowerCase().endsWith(expected.suffix);
    callback(valid ? null : new Error(`Select a valid ${expected?.suffix || "build"} file.`), valid);
  },
}).fields(Object.keys(fieldFiles).map((name) => ({ name, maxCount: 1 })));

function buildUpload(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();
    for (const files of Object.values(req.files || {})) {
      for (const file of files) fs.rmSync(file.path, { force: true });
    }
    const message = error.code === "LIMIT_FILE_SIZE"
      ? `Each build file must be ${process.env.MAX_BUILD_FILE_MB || 1024} MB or smaller.`
      : error.message;
    return res.status(400).json({ message });
  });
}

module.exports = buildUpload;
