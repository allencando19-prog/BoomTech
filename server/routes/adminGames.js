const express = require("express");
const mongoose = require("mongoose");
const Game = require("../models/Game");
const Build = require("../models/Build");
const gameUpload = require("../middleware/gameUpload");
const { uploadUrl, removeStoredFile } = require("../config/uploads");

const router = express.Router();
const allowedFields = ["title", "description", "viewerType", "mobileOnly", "activeBuildId", "status"];
const { assetFiles, cleanupGameAssets } = require("../utils/gameFiles");
const assetFields = ["backgroundColor", "modelBackgroundColor", "alignment", "fillColor", "fillColorSolid", "fillStyle", "fillColorMid1", "fillColorMid2", "fillColorEnd", "fillColorStopCount", "fillColorStopPositions", "emptyColor", "barWidth", "barHeight", "barRadius", "loadingText", "targetImageName", "trackerPackage"];
const hexColor = /^#[0-9a-fA-F]{6}$/;
const slugify = (title) => title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const targetName = (filename) => filename.replace(/\.[^.]+$/, "").replace(/_/g, " ");

function assetData(req) {
  const body = req.body.assets || {};
  const assets = {};
  for (const field of assetFields) {
    const value = req.body[field] ?? body[field];
    if (value !== undefined) {
      if (field === "fillColorStopPositions" && typeof value === "string") {
        try {
          assets[field] = JSON.parse(value);
        } catch {
          assets[field] = value;
        }
      } else {
        assets[field] = value;
      }
    }
  }
  for (const [field, urlField] of Object.entries(assetFiles)) {
    if (req.files?.[field]?.[0]) assets[urlField] = uploadUrl(req.files[field][0].path);
  }
  if (req.files?.targetImage?.[0] && !assets.targetImageName?.trim()) {
    assets.targetImageName = targetName(req.files.targetImage[0].originalname);
  }
  if (req.files?.targetImages?.length) {
    assets.targetImages = req.files.targetImages.map((file) => ({
      name: targetName(file.originalname),
      url: uploadUrl(file.path),
    }));
  }
  return assets;
}

function invalidAssets(assets) {
  const invalidStops = (assets.fillColorStopCount !== undefined && (!Number.isInteger(Number(assets.fillColorStopCount)) || Number(assets.fillColorStopCount) < 2 || Number(assets.fillColorStopCount) > 4))
    || (assets.fillColorStopPositions !== undefined && (!Array.isArray(assets.fillColorStopPositions)
      || assets.fillColorStopPositions.length > 4
      || assets.fillColorStopPositions.some((position) => !Number.isFinite(Number(position)) || Number(position) < 0 || Number(position) > 100)
      || (assets.fillColorStopCount !== undefined && assets.fillColorStopPositions.length !== Number(assets.fillColorStopCount))));
  return invalidStops
    || (assets.trackerPackage !== undefined && !["custom", "nido"].includes(assets.trackerPackage))
    || ["backgroundColor", "modelBackgroundColor", "fillColor", "fillColorSolid", "fillColorMid1", "fillColorMid2", "fillColorEnd", "emptyColor"].some((field) => assets[field] !== undefined && !hexColor.test(assets[field]))
    || new Set((assets.targetImages || []).map((target) => target.name.toLowerCase())).size !== (assets.targetImages || []).length
    || Boolean(assets.targetImageUrl && assets.targetImages?.length);
}

function hasImageTarget(assets) {
  return Boolean(assets.targetImageUrl || assets.targetImages?.length);
}

async function uniqueSlug(title, exceptId) {
  const base = slugify(title);
  if (!base) return null;
  let slug = base;
  let suffix = 2;
  while (await Game.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) })) slug = `${base}-${suffix++}`;
  return slug;
}

function gameData(body = {}) {
  const data = Object.fromEntries(
    allowedFields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]),
  );
  if (data.activeBuildId === "") data.activeBuildId = null;
  return data;
}

async function validateActiveBuild(gameId, activeBuildId) {
  if (!activeBuildId) return null;
  if (!mongoose.isValidObjectId(activeBuildId)) return false;
  return Build.findOne({ _id: activeBuildId, gameId, deletedAt: null, status: "ready" });
}

router.get("/", async (_req, res) => {
  try {
    const games = await Game.find({ deletedAt: null }).sort({ updatedAt: -1 });
    return res.json({ games });
  } catch (error) {
    console.error("Admin game listing failed:", error);
    return res.status(500).json({ message: "Unable to load games right now." });
  }
});

router.post("/", gameUpload, async (req, res) => {
  const data = gameData(req.body);
  const assets = assetData(req);
  if (!data.title || !slugify(data.title) || invalidAssets(assets)) {
    cleanupGameAssets(assets);
    return res.status(400).json({ message: "Enter a valid game title and asset colors." });
  }
  if (data.status === "published") {
    cleanupGameAssets(assets);
    return res.status(400).json({ message: "Create a ready build before publishing the game." });
  }
  try {
    const slug = await uniqueSlug(data.title);
    const game = await Game.create({ ...data, slug, assets, activeBuildId: null, createdBy: req.admin.id });
    res.locals.auditTarget = { id: game.id, name: game.title };
    return res.status(201).json({ game });
  } catch (error) {
    cleanupGameAssets(assets);
    if (error.code === 11000) return res.status(409).json({ message: "That game URL is already in use. Please try again." });
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the game details and try again." });
    }
    console.error("Game creation failed:", error);
    return res.status(500).json({ message: "Unable to create the game right now." });
  }
});

router.patch("/:id", gameUpload, async (req, res) => {
  const assets = assetData(req);
  if (!mongoose.isValidObjectId(req.params.id)) {
    cleanupGameAssets(assets);
    return res.status(404).json({ message: "Game not found." });
  }
  const data = gameData(req.body);
  try {
    const game = await Game.findOne({ _id: req.params.id, deletedAt: null });
    if (!game) {
      cleanupGameAssets(assets);
      return res.status(404).json({ message: "Game not found." });
    }
    if (invalidAssets(assets) || (data.title !== undefined && !slugify(data.title))) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Enter a valid game title and asset colors." });
    }

    const selectedBuildId = data.activeBuildId !== undefined
      ? data.activeBuildId
      : game.activeBuildId;
    const selectedBuild = await validateActiveBuild(game.id, selectedBuildId);
    if (selectedBuildId && !selectedBuild) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Select a ready build linked to this game." });
    }
    const nextViewerType = data.viewerType || game.viewerType;
    if ((data.status || game.status) === "published" && !selectedBuild) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Published games require a ready active build." });
    }
    if ((data.status || game.status) === "published" && nextViewerType === "assets3d" && !selectedBuild.modelUrl) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Select a ready GLB build before publishing a 3D asset." });
    }
    if ((data.status || game.status) === "published" && nextViewerType !== "assets3d" && selectedBuild.modelUrl) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Select a ready Unity build for this viewer category." });
    }
    if ((data.status || game.status) === "published"
      && (data.viewerType || game.viewerType) === "image"
      && !hasImageTarget({ ...game.assets, ...assets })) {
      cleanupGameAssets(assets);
      return res.status(400).json({ message: "Upload a target image before publishing an image tracker game." });
    }

    const replaced = Object.values(assetFiles).map((field) => assets[field] && game.assets?.[field]).filter(Boolean);
    if (assets.targetImages) {
      replaced.push(...(game.assets?.targetImages || []).map((target) => target.url), game.assets?.targetImageUrl);
      assets.targetImageUrl = "";
    } else if (assets.targetImageUrl) {
      replaced.push(...(game.assets?.targetImages || []).map((target) => target.url));
      assets.targetImages = [];
    }
    if (!game.slug || (data.title !== undefined && data.title !== game.title)) game.slug = await uniqueSlug(data.title || game.title, game._id);
    Object.assign(game, data);
    Object.assign(game.assets, assets);
    await game.save();
    for (const url of replaced) removeStoredFile(url);
    res.locals.auditTarget = { id: game.id, name: game.title };
    return res.json({ game });
  } catch (error) {
    cleanupGameAssets(assets);
    if (error.code === 11000) return res.status(409).json({ message: "That game URL is already in use. Please try again." });
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the game details and try again." });
    }
    console.error("Game update failed:", error);
    return res.status(500).json({ message: "Unable to update the game right now." });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Game not found." });
  }
  try {
    const game = await Game.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { deletedAt: new Date(), status: "draft" },
    );
    if (!game) return res.status(404).json({ message: "Game not found." });
    res.locals.auditTarget = { id: game.id, name: game.title };
    return res.json({ message: "Game moved to the Recycle Bin." });
  } catch (error) {
    console.error("Game deletion failed:", error);
    return res.status(500).json({ message: "Unable to delete the game right now." });
  }
});

module.exports = router;
