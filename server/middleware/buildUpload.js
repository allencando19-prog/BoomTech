const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
const { uploadDirectory, uploadUrl } = require("../config/uploads");

const streamingExtensions = new Set([".mp4", ".webm", ".m4v", ".mov", ".ogv", ".mpg", ".mpeg", ".zpt"]);

function streamingAssetFilename(originalname = "") {
  const filename = path.basename(originalname.replace(/\\/g, "/"));
  return filename && !filename.startsWith(".") ? filename : null;
}

const fieldFiles = {
  dataFile: { suffix: ".data", storedName: "build.data" },
  wasmFile: { suffix: ".wasm", storedName: "build.wasm" },
  frameworkFile: { suffix: ".framework.js", storedName: "build.framework.js" },
  loaderFile: { suffix: ".loader.js", storedName: "build.loader.js" },
  brFile: { suffix: ".br", storedName: "build.br" }, // Existing attachments remain supported.
};

const storage = multer.diskStorage({
  destination: (req, _file, callback) => {
    req.buildUploadId ||= crypto.randomUUID();
    const directory = path.join(uploadDirectory, "builds", req.buildUploadId);
    fs.mkdirSync(directory, { recursive: true });
    req.buildUploadDirectory = directory;
    callback(null, directory);
  },
  filename: (req, file, callback) => {
    if (file.fieldname === "streamingAssets") {
      const filename = streamingAssetFilename(file.originalname);
      if (!filename) return callback(new Error("Choose a named file for Streaming Assets."));
      const extension = path.extname(filename).toLowerCase();
      if (!streamingExtensions.has(extension)) return callback(new Error("Choose a supported Streaming Assets file, including .zpt, .mp4, or .webm."));
      req.streamingAssetNames ||= new Set();
      const uniqueName = filename.toLowerCase();
      if (req.streamingAssetNames.has(uniqueName)) return callback(new Error(`Duplicate Streaming Assets filename: ${filename}.`));
      req.streamingAssetNames.add(uniqueName);
      const destination = path.join(req.buildUploadDirectory, "StreamingAssets");
      fs.mkdirSync(destination, { recursive: true });
      file.streamingRelativePath = filename;
      req.streamingAssetsUrl = `${uploadUrl(destination)}/`;
      return callback(null, path.join("StreamingAssets", filename));
    }
    const name = fieldFiles[file.fieldname].storedName;
    const extension = file.originalname.toLowerCase().endsWith(".unityweb") ? ".unityweb"
      : file.originalname.toLowerCase().endsWith(".br") ? ".br" : "";
    callback(null, file.fieldname === "brFile" ? name : `${name}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_BUILD_FILE_MB || 1024) * 1024 * 1024,
    files: 30,
  },
  fileFilter: (_req, file, callback) => {
    if (file.fieldname === "streamingAssets") {
      const filename = streamingAssetFilename(file.originalname);
      const valid = filename && streamingExtensions.has(path.extname(filename).toLowerCase());
      return callback(valid ? null : new Error("Choose a supported Streaming Assets file (.zpt, .mp4, .webm, .m4v, .mov, .ogv, .mpg, or .mpeg)."), Boolean(valid));
    }
    const expected = fieldFiles[file.fieldname];
    const name = file.originalname.toLowerCase();
    const compressed = file.fieldname !== "loaderFile" && file.fieldname !== "brFile";
    const valid = expected && (name.endsWith(expected.suffix)
      || (file.fieldname !== "brFile" && name.endsWith(`${expected.suffix}.br`))
      || (compressed && name.endsWith(`${expected.suffix}.unityweb`)));
    callback(valid ? null : new Error(`Select a valid ${expected?.suffix || "build"} file${compressed ? ", including .br or .unityweb" : file.fieldname === "loaderFile" ? " or .br" : ""}.`), valid);
  },
}).fields([
  ...Object.keys(fieldFiles).map((name) => ({ name, maxCount: 1 })),
  { name: "streamingAssets", maxCount: 25 },
]);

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
