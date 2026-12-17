const express = require("express");
const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const Game = require("../models/Game");
const Play = require("../models/Play");

const router = express.Router();
const pageSize = 10;

function record(play) {
  return {
    uuid: play.uuid,
    game_id: play.gameId,
    created_at: play.createdAt,
    updated_at: play.updatedAt || play.createdAt,
  };
}

function parsePlayedAt(value) {
  if (value === undefined) return new Date();
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

router.get("/", async (_req, res) => {
  try {
    const [games, counts] = await Promise.all([
      Game.find({ deletedAt: null }).select("title viewerType status uuid createdAt updatedAt").lean(),
      Play.aggregate([
        { $group: { _id: "$gameId", count: { $sum: 1 }, lastPlayed: { $max: "$createdAt" }, gameTitle: { $last: "$gameTitle" } } },
      ]),
    ]);
    for (const game of games) {
      if (!game.uuid) {
        const uuid = randomUUID();
        const result = await Game.updateOne({ _id: game._id, uuid: { $exists: false } }, { $set: { uuid } }, { timestamps: false });
        game.uuid = result.modifiedCount ? uuid : (await Game.findById(game._id).select("uuid").lean()).uuid;
      }
    }
    const gameById = new Map(games.map((game) => [String(game._id), game]));
    const countById = new Map(counts.map((item) => [String(item._id), item]));
    const items = games.map((game) => {
      const count = countById.get(String(game._id));
      return { gameId: game._id, uuid: game.uuid, createdAt: game.createdAt, updatedAt: game.updatedAt, title: game.title, viewerType: game.viewerType, status: game.status, count: count?.count || 0, lastPlayed: count?.lastPlayed || null };
    });
    for (const count of counts) {
      if (!gameById.has(String(count._id))) {
        items.push({ gameId: count._id, uuid: null, createdAt: null, updatedAt: null, title: count.gameTitle, viewerType: null, status: "deleted", count: count.count, lastPlayed: count.lastPlayed });
      }
    }
    items.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
    return res.json({ totalPlays: counts.reduce((sum, item) => sum + item.count, 0), games: items });
  } catch (error) {
    console.error("Play report failed:", error);
    return res.status(500).json({ message: "Unable to load play activity right now." });
  }
});

router.get("/games/:gameId", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.gameId)) return res.status(404).json({ message: "Game not found." });
  const page = Number(req.query.page || 1);
  if (!Number.isSafeInteger(page) || page < 1) return res.status(400).json({ message: "Enter a valid page number." });
  try {
    const filter = { gameId: req.params.gameId };
    const [total, plays] = await Promise.all([
      Play.countDocuments(filter),
      Play.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    ]);
    for (const play of plays) {
      if (!play.uuid) {
        const uuid = randomUUID();
        const result = await Play.updateOne({ _id: play._id, uuid: { $exists: false } }, { $set: { uuid } }, { timestamps: false });
        play.uuid = result.modifiedCount ? uuid : (await Play.findById(play._id).select("uuid").lean()).uuid;
      }
    }
    return res.json({ plays: plays.map(record), page, pages: Math.max(1, Math.ceil(total / pageSize)), total });
  } catch (error) {
    console.error("Game plays failed:", error);
    return res.status(500).json({ message: "Unable to load game plays right now." });
  }
});

router.post("/", async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.game_id)) return res.status(400).json({ message: "Select a valid game." });
  const playedAt = parsePlayedAt(req.body.created_at);
  if (!playedAt) return res.status(400).json({ message: "Enter a valid play time." });
  try {
    const game = await Game.findOne({ _id: req.body.game_id, deletedAt: null });
    if (!game) return res.status(404).json({ message: "Game not found." });
    const play = await Play.create({ gameId: game._id, buildId: game.activeBuildId, gameTitle: game.title, createdAt: playedAt });
    res.locals.auditTarget = { id: play.uuid, name: game.title };
    return res.status(201).json({ play: record(play) });
  } catch (error) {
    console.error("Play creation failed:", error);
    return res.status(500).json({ message: "Unable to create the play record right now." });
  }
});

router.patch("/:uuid", async (req, res) => {
  if (req.body.created_at === undefined) return res.status(400).json({ message: "Enter a play time." });
  const playedAt = parsePlayedAt(req.body.created_at);
  if (!playedAt) return res.status(400).json({ message: "Enter a valid play time." });
  try {
    const play = await Play.findOne({ uuid: req.params.uuid });
    if (!play) return res.status(404).json({ message: "Play record not found." });
    play.createdAt = playedAt;
    await play.save();
    res.locals.auditTarget = { id: play.uuid, name: play.gameTitle };
    return res.json({ play: record(play) });
  } catch (error) {
    console.error("Play update failed:", error);
    return res.status(500).json({ message: "Unable to update the play record right now." });
  }
});

router.delete("/:uuid", async (req, res) => {
  try {
    const play = await Play.findOneAndDelete({ uuid: req.params.uuid });
    if (!play) return res.status(404).json({ message: "Play record not found." });
    res.locals.auditTarget = { id: play.uuid, name: play.gameTitle };
    return res.json({ message: "Play record deleted." });
  } catch (error) {
    console.error("Play deletion failed:", error);
    return res.status(500).json({ message: "Unable to delete the play record right now." });
  }
});

module.exports = router;
