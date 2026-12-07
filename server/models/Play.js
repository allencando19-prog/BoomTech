const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const playSchema = new mongoose.Schema({
  uuid: { type: String, default: randomUUID, unique: true, sparse: true },
  gameId: { type: mongoose.Schema.Types.ObjectId, ref: "Game", required: true },
  buildId: { type: mongoose.Schema.Types.ObjectId, ref: "Build", default: null },
  gameTitle: { type: String, required: true },
}, { timestamps: true });

playSchema.index({ gameId: 1, createdAt: -1 });
playSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Play", playSchema);
