const { removeStoredFile } = require("../config/uploads");

const fileFields = ["modelUrl", "usdzUrl", "oggUrl", "dataUrl", "wasmUrl", "frameworkUrl", "loaderUrl", "brUrl"];

function removeBuildFiles(build) {
  for (const field of fileFields) removeStoredFile(build[field]);
  for (const asset of build.streamingAssets || []) removeStoredFile(asset.url);
}

module.exports = { fileFields, removeBuildFiles };
