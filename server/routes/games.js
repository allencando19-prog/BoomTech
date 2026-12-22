const express = require("express");
const mongoose = require("mongoose");
const Game = require("../models/Game");
const Build = require("../models/Build");
const Play = require("../models/Play");

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const games = await Game.find({ deletedAt: null, status: "published", activeBuildId: { $ne: null } })
      .sort({ createdAt: -1 })
      .select("-createdBy")
      .populate({ path: "activeBuildId", match: { deletedAt: null, status: "ready" }, select: "_id gameId modelUrl" });
    return res.json({ games: games.filter((game) => game.activeBuildId && (game.viewerType === "assets3d" ? game.activeBuildId.modelUrl : !game.activeBuildId.modelUrl)) });
  } catch (error) {
    console.error("Game listing failed:", error);
    return res.status(500).json({ message: "Unable to load games right now." });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(req.params.id)) {
    return res.status(404).json({ message: "Game not found." });
  }
  try {
    const game = await Game.findOne({
      ...(mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id }),
      deletedAt: null, status: "published",
      activeBuildId: { $ne: null },
    }).select("-createdBy").lean();
    if (!game) return res.status(404).json({ message: "Game not found." });

    const activeBuild = await Build.findOne({
      _id: game.activeBuildId,
      gameId: game._id,
      deletedAt: null, status: "ready",
    }).select("-createdBy").lean();
    if (!activeBuild || (game.viewerType === "assets3d" ? !activeBuild.modelUrl : Boolean(activeBuild.modelUrl))) return res.status(404).json({ message: "This game has no ready build." });
    return res.json({ game: { ...game, activeBuild } });
  } catch (error) {
    console.error("Game lookup failed:", error);
    return res.status(500).json({ message: "Unable to load this game right now." });
  }
});

router.post("/:id/plays", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Game not found." });
  }
  try {
    const game = await Game.findOne({ _id: req.params.id, deletedAt: null, status: "published", activeBuildId: { $ne: null } });
    if (!game) return res.status(404).json({ message: "Game not found." });
    const build = await Build.findOne({ _id: game.activeBuildId, gameId: game._id, deletedAt: null, status: "ready" });
    if (!build || (game.viewerType === "assets3d" ? !build.modelUrl : Boolean(build.modelUrl))) return res.status(404).json({ message: "This game has no ready build." });
    await Play.create({ gameId: game._id, buildId: build._id, gameTitle: game.title });
    return res.status(201).json({ message: "Play recorded." });
  } catch (error) {
    console.error("Play recording failed:", error);
    return res.status(500).json({ message: "Unable to record this play right now." });
  }
});

module.exports = router;
