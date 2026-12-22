const fs = require("node:fs");

function setUnityFileHeaders(res, filePath) {
  if (filePath.endsWith(".glb")) {
    res.setHeader("Content-Type", "model/gltf-binary");
    return;
  }
  if (filePath.endsWith(".ogg")) {
    res.setHeader("Content-Type", "audio/ogg");
    return;
  }
  if (!filePath.endsWith(".br") && !filePath.endsWith(".unityweb")) return;

  let encoding = "br";
  if (filePath.endsWith(".unityweb")) {
    const header = Buffer.alloc(2);
    const fd = fs.openSync(filePath, "r");
    try {
      fs.readSync(fd, header, 0, 2, 0);
    } finally {
      fs.closeSync(fd);
    }
    if (header[0] === 0x1f && header[1] === 0x8b) encoding = "gzip";
  }

  res.setHeader("Content-Encoding", encoding);
  if (/\.wasm\.(br|unityweb)$/.test(filePath)) res.setHeader("Content-Type", "application/wasm");
  else if (/\.js\.(br|unityweb)$/.test(filePath)) res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  else res.setHeader("Content-Type", "application/octet-stream");
}

module.exports = { setUnityFileHeaders };
