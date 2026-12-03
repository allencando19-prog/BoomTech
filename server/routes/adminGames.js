const express = require("express");
const mongoose = require("mongoose");
const Game = require("../models/Game");
const Build = require("../models/Build");
const { removeBuildFiles } = require("../utils/buildFiles");

const router = express.Router();
const allowedFields = ["title", "description", "viewerType", "activeBuildId", "status"];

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
  return Build.findOne({ _id: activeBuildId, gameId, status: "ready" });
}

router.get("/", async (_req, res) => {
  try {
    const games = await Game.find().sort({ updatedAt: -1 });
    return res.json({ games });
  } catch (error) {
    console.error("Admin game listing failed:", error);
    return res.status(500).json({ message: "Unable to load games right now." });
  }
});

router.post("/", async (req, res) => {
  const data = gameData(req.body);
  if (!data.title) return res.status(400).json({ message: "Game title is required." });
  if (data.status === "published") {
    return res.status(400).json({ message: "Create a ready build before publishing the game." });
  }
  try {
    const game = await Game.create({ ...data, activeBuildId: null, createdBy: req.admin.id });
    return res.status(201).json({ game });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Check the game details and try again." });
    }
    console.error("Game creation failed:", error);
    return res.status(500).json({ message: "Unable to create the game right now." });
  }
});

router.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Game not found." });
  }
  const data = gameData(req.body);
  try {
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ message: "Game not found." });

    const selectedBuildId = data.activeBuildId !== undefined
      ? data.activeBuildId
      : game.activeBuildId;
    const selectedBuild = await validateActiveBuild(game.id, selectedBuildId);
    if (selectedBuildId && !selectedBuild) {
      return res.status(400).json({ message: "Select a ready build linked to this game." });
    }
    if ((data.status || game.status) === "published" && !selectedBuild) {
      return res.status(400).json({ message: "Published games require a ready active build." });
    }

    Object.assign(game, data);
    await game.save();
    return res.json({ game });
  } catch (error) {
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
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ message: "Game not found." });
    const builds = await Build.find({ gameId: game._id });
    for (const build of builds) removeBuildFiles(build);
    await Build.deleteMany({ gameId: game._id });
    await game.deleteOne();
    return res.json({ message: "Game and its builds deleted." });
  } catch (error) {
    console.error("Game deletion failed:", error);
    return res.status(500).json({ message: "Unable to delete the game right now." });
  }
});

module.exports = router;
