const express = require("express");
const mongoose = require("mongoose");
const Game = require("../models/Game");
const Build = require("../models/Build");
const { purge } = require("../utils/recycleBin");
const { recordAudit } = require("../utils/audit");

const router = express.Router();
const deleted = { deletedAt: { $ne: null } };

router.get("/", async (_req, res) => {
  const games = await Game.find(deleted).select("title deletedAt purging").sort({ deletedAt: -1 }).lean();
  const linkedBuilds = await Build.find({ gameId: { $in: games.map(game => game._id) }, purging: { $ne: true } })
    .select("gameId version").lean();
  const versions = new Map();
  for (const build of linkedBuilds) {
    const id = String(build.gameId);
    if (!versions.has(id)) versions.set(id, []);
    versions.get(id).push(build.version);
  }
  for (const game of games) {
    game.buildVersions = versions.get(String(game._id)) || [];
    game.buildCount = game.buildVersions.length;
  }

  const builds = await Build.find(deleted).select("version gameId deletedAt purging")
    .populate("gameId", "title deletedAt").sort({ deletedAt: -1 }).lean();
  res.json({ games, builds: builds.filter(build => !build.gameId?.deletedAt) });
});

router.param("kind", (req, res, next, kind) => {
  if (!["games", "builds"].includes(kind) || !mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ message: "Item not found." });
  }
  req.binModel = kind === "games" ? Game : Build;
  next();
});

async function audit(req, item, action) {
  const game = req.binModel === Game;
  await recordAudit(req.admin, action, game ? "game" : "build", {
    id: item.id, name: game ? item.title : `Build ${item.version}`,
  });
}

router.patch("/:kind/:id", async (req, res) => {
  const filter = { _id: req.params.id, ...deleted, purging: { $ne: true } };
  const update = { deletedAt: null, status: "draft" };
  if (req.binModel === Game) {
    const game = await Game.findOne(filter);
    if (!game) return res.status(404).json({ message: "Game unavailable." });
    if (await Build.exists({ gameId: game._id, purging: true })) {
      return res.status(409).json({ message: "A linked build has an unfinished permanent deletion. The game cannot be restored safely." });
    }
    // Include builds hidden only by the parent game's deletion.
    await Build.updateMany(
      { gameId: game._id, purging: { $ne: true } },
      { $set: { deletedAt: null, status: "draft" } },
    );
    update.activeBuildId = null;
  } else {
    const build = await Build.findOne(filter);
    if (!build) return res.status(404).json({ message: "Build unavailable." });
    const parent = build.gameId ? await Game.findById(build.gameId) : null;
    if (parent?.deletedAt) return res.status(409).json({ message: "Restore the game and its builds together from the Games tab." });
    const references = { activeBuildId: build._id };
    if (parent) references._id = { $ne: parent._id };
    if (await Game.exists(references)) {
      return res.status(409).json({ message: "Another game references this build. Check its active build first." });
    }
    filter.gameId = build.gameId ?? null;
    if (!parent) update.gameId = null;
  }
  const item = await req.binModel.findOneAndUpdate(filter, update);
  if (!item) return res.status(404).json({ message: "Item unavailable." });
  await audit(req, item, "restore");
  if (update.gameId === null) return res.json({ message: "Build restored as an unassigned draft." });
  res.json({ message: req.binModel === Game ? "Game and any linked builds restored as drafts." : "Build restored as a draft." });
});

router.delete("/:kind/:id", async (req, res) => {
  const filter = { _id: req.params.id, ...deleted };
  const candidate = await req.binModel.findOne(filter);
  if (!candidate) return res.status(404).json({ message: "Item unavailable." });
  const conflict = await purge(req.binModel, candidate, req.admin);
  if (conflict) return res.status(409).json({ message: conflict });
  res.json({ message: req.binModel === Game ? "Game and all builds permanently deleted." : "Build permanently deleted." });
});

router.use((error, _req, res, _next) => {
  console.error("Recycle Bin request failed:", error);
  res.status(500).json({ message: "Recycle Bin request failed. Refresh and try again." });
});

module.exports = router;
