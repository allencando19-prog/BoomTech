const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
const { uploadDirectory } = require("../config/uploads");

const fields = { thumbnail: ".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm", logo: ".png,.jpg,.jpeg,.webp", targetImage: ".png,.jpg,.jpeg,.webp", targetImages: ".png,.jpg,.jpeg,.webp", arCamera: ".js", tracker: ".js", opencv: ".js" };
const upload = multer({
  storage: multer.diskStorage({
    destination(req, _file, cb) {
      req.gameUploadId ||= crypto.randomUUID();
      const directory = path.join(uploadDirectory, "games", req.gameUploadId);
      fs.mkdirSync(directory, { recursive: true });
      cb(null, directory);
    },
    filename(_req, file, cb) {
      const extension = path.extname(file.originalname).toLowerCase();
      cb(null, file.fieldname === "targetImages" ? `${crypto.randomUUID()}${extension}` : `${file.fieldname}${extension}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const allowed = fields[file.fieldname]?.split(",");
    const valid = allowed?.some((suffix) => file.originalname.toLowerCase().endsWith(suffix));
    cb(valid ? null : new Error("Invalid game asset file."), valid);
  },
}).fields(Object.keys(fields).map((name) => ({ name, maxCount: name === "targetImages" ? 20 : 1 })));

function gameUpload(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();
    for (const files of Object.values(req.files || {})) {
      for (const file of files) fs.rmSync(file.path, { force: true });
    }
    return res.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "Each asset must be 20 MB or smaller." : error.message });
  });
}

module.exports = gameUpload;
