const express = require("express");
const mongoose = require("mongoose");
const Build = require("../models/Build");
const Game = require("../models/Game");
const buildUpload = require("../middleware/buildUpload");
const { removeStoredFile, uploadUrl } = require("../config/uploads");
const { fileFields } = require("../utils/buildFiles");

const router = express.Router();
const modelFields = new Set(["modelUrl", "oggUrl"]);
const uploadFields = {
  modelFile: "modelUrl",
  oggFile: "oggUrl",
  dataFile: "dataUrl",
  wasmFile: "wasmUrl",
  frameworkFile: "frameworkUrl",
  loaderFile: "loaderUrl",
  brFile: "brUrl",
};

function uploadedData(req) {
  return Object.fromEntries(
    Object.entries(uploadFields)
      .filter(([field]) => req.files?.[field]?.[0])
      .map(([field, urlField]) => [urlField, uploadUrl(req.files[field][0].path)]),
  );
}

function uploadedStreamingAssets(req) {
  return (req.files?.streamingAssets || []).map((file) => ({
    path: file.streamingRelativePath,
    url: uploadUrl(file.path),
  }));
}

function removeUploads(data, streamingAssets = []) {
  for (const field of fileFields) removeStoredFile(data[field]);
  for (const asset of streamingAssets) removeStoredFile(asset.url);
}

function buildData(body = {}) {
  return Object.fromEntries(
    ["gameId", "version", "description", "status"]
      .filter((field) => body[field] !== undefined)
      .map((field) => [field, body[field]]),
  );
}

router.get("/", async (_req, res) => {
  try {
    // Builds inherit their game's visibility without losing independent deletions.
    const deletedGames = await Game.distinct("_id", { deletedAt: { $ne: null } });
    const builds = await Build.find({ deletedAt: null, gameId: { $nin: deletedGames } }).sort({ updatedAt: -1 });
    return res.json({ builds });
  } catch (error) {
    console.error("Build listing failed:", error);
    return res.status(500).json({ message: "Unable to load builds right now." });
  }
});

router.post("/", buildUpload, async (req, res) => {
  const files = uploadedData(req);
  const streamingAssets = uploadedStreamingAssets(req);
  const data = buildData(req.body);
  let createdBuild;
  if (!mongoose.isValidObjectId(data.gameId)) {
    removeUploads(files, streamingAssets);
    return res.status(400).json({ message: "Select a valid game." });
  }
  try {
    const game = await Game.findOne({ _id: data.gameId, deletedAt: null });
    if (!game) {
      removeUploads(files, streamingAssets);
      return res.status(400).json({ message: "The selected game no longer exists." });
    }
    if (!data.version || (game.viewerType === "assets3d" ? !files.modelUrl || Object.keys(files).some((field) => !modelFields.has(field)) || streamingAssets.length : Object.keys(files).some((field) => modelFields.has(field)) || ["dataUrl", "wasmUrl", "frameworkUrl", "loaderUrl"].some((field) => !files[field]))) {
      removeUploads(files, streamingAssets);
      return res.status(400).json({ message: game.viewerType === "assets3d" ? "Version and one GLB model are required." : "Version and all four Unity build files are required." });
    }
    createdBuild = await Build.create({ ...data, ...files, ...(streamingAssets.length ? { streamingAssets, streamingAssetsUrl: req.streamingAssetsUrl } : {}), createdBy: req.admin.id });
    if (createdBuild.status === "ready" && !game.activeBuildId) {
      game.activeBuildId = createdBuild._id;
      await game.save();
    }
    res.locals.auditTarget = { id: createdBuild.id, name: `${game.title} · ${createdBuild.version}` };
    return res.status(201).json({ build: createdBuild });
  } catch (error) {
    if (createdBuild) await createdBuild.deleteOne().catch(() => {});
    removeUploads(files, streamingAssets);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the build details and try again." });
    }
    console.error("Build creation failed:", error);
    return res.status(500).json({ message: "Unable to create the build right now." });
  }
});

router.patch("/:id", buildUpload, async (req, res) => {
  const files = uploadedData(req);
  const streamingAssets = uploadedStreamingAssets(req);
  if (!mongoose.isValidObjectId(req.params.id)) {
    removeUploads(files, streamingAssets);
    return res.status(404).json({ message: "Build not found." });
  }

  try {
    const build = await Build.findOne({ _id: req.params.id, deletedAt: null });
    if (!build || (build.gameId && await Game.exists({ _id: build.gameId, deletedAt: { $ne: null } }))) {
      removeUploads(files, streamingAssets);
      return res.status(404).json({ message: "Build not found." });
    }
    const data = buildData(req.body);
    const nextGameId = data.gameId || build.gameId;
    const nextGame = mongoose.isValidObjectId(nextGameId) ? await Game.findOne({ _id: nextGameId, deletedAt: null }) : null;
    if (!nextGame) {
      removeUploads(files, streamingAssets);
      return res.status(400).json({ message: "Select a valid game." });
    }
    if (nextGame.viewerType === "assets3d" ? (!files.modelUrl && !build.modelUrl) || Object.keys(files).some((field) => !modelFields.has(field)) || streamingAssets.length : Object.keys(files).some((field) => modelFields.has(field)) || Boolean(build.modelUrl)) {
      removeUploads(files, streamingAssets);
      return res.status(400).json({ message: nextGame.viewerType === "assets3d" ? "Select a GLB model for this 3D asset build." : "Select a Unity build for this game." });
    }

    const activeGame = await Game.findOne({ activeBuildId: build._id });
    const movingGame = String(nextGameId) !== String(build.gameId);
    if (activeGame && (movingGame || (data.status && data.status !== "ready"))) {
      removeUploads(files, streamingAssets);
      return res.status(400).json({ message: "Choose another active build for this game before changing this build." });
    }

    const previousFiles = Object.fromEntries(fileFields.map((field) => [field, build[field]]));
    const previousStreamingAssets = build.streamingAssets || [];
    Object.assign(build, data, files);
    if (nextGame.viewerType === "assets3d" && files.modelUrl) {
      for (const field of ["dataUrl", "wasmUrl", "frameworkUrl", "loaderUrl", "brUrl"]) build[field] = "";
      build.streamingAssets = [];
      build.streamingAssetsUrl = "";
    } else if (streamingAssets.length) {
      build.streamingAssets = streamingAssets;
      build.streamingAssetsUrl = req.streamingAssetsUrl;
    }
    await build.save();
    for (const field of fileFields) {
      if (files[field] || (nextGame.viewerType === "assets3d" && files.modelUrl && !modelFields.has(field))) removeStoredFile(previousFiles[field]);
    }
    if (streamingAssets.length || (nextGame.viewerType === "assets3d" && files.modelUrl)) {
      for (const asset of previousStreamingAssets) removeStoredFile(asset.url);
    }
    res.locals.auditTarget = { id: build.id, name: `Build ${build.version}` };
    return res.json({ build });
  } catch (error) {
    removeUploads(files, streamingAssets);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the build details and try again." });
    }
    console.error("Build update failed:", error);
    return res.status(500).json({ message: "Unable to update the build right now." });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Build not found." });
  }
  try {
    const build = await Build.findOne({ _id: req.params.id, deletedAt: null });
    if (!build || (build.gameId && await Game.exists({ _id: build.gameId, deletedAt: { $ne: null } }))) return res.status(404).json({ message: "Build not found." });
    if (await Game.exists({ activeBuildId: build._id })) {
      return res.status(400).json({ message: "Choose another active build for this game before deleting this build." });
    }
    build.deletedAt = new Date();
    await build.save();
    res.locals.auditTarget = { id: build.id, name: `Build ${build.version}` };
    return res.json({ message: "Build moved to the Recycle Bin." });
  } catch (error) {
    console.error("Build deletion failed:", error);
    return res.status(500).json({ message: "Unable to delete the build right now." });
  }
});

module.exports = router;
