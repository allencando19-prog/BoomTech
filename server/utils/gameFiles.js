const { removeStoredFile } = require("../config/uploads");

const assetFiles = { thumbnail: "thumbnailUrl", logo: "logoUrl", targetImage: "targetImageUrl", arCamera: "arCameraUrl", tracker: "trackerUrl", opencv: "opencvUrl" };

function cleanupGameAssets(assets) {
  for (const field of Object.values(assetFiles)) removeStoredFile(assets[field]);
  for (const target of assets.targetImages || []) removeStoredFile(target.url);
}

module.exports = { assetFiles, cleanupGameAssets };
