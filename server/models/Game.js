const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const gameSchema = new mongoose.Schema(
  {
    uuid: { type: String, default: randomUUID, unique: true, sparse: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, sparse: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    mobileOnly: { type: Boolean, default: true },
    assets: {
      thumbnailUrl: { type: String, default: "" },
      logoUrl: { type: String, default: "" },
      backgroundColor: { type: String, default: "#111216" },
      modelBackgroundColor: { type: String, default: "#111216" },
      alignment: { type: String, enum: ["top", "center", "bottom"], default: "center" },
      fillColor: { type: String, default: "#60a5fa" },
      fillColorSolid: { type: String, default: "#ffd447" },
      fillStyle: { type: String, enum: ["solid", "gradient"], default: "gradient" },
      fillColorMid1: { type: String, default: "#ed5b9c" },
      fillColorMid2: { type: String, default: "#ffd447" },
      fillColorEnd: { type: String, default: "#ffd05a" },
      fillColorStopCount: { type: Number, min: 2, max: 4, default: 3 },
      fillColorStopPositions: { type: [{ type: Number, min: 0, max: 100 }], default: [0, 50, 100] },
      emptyColor: { type: String, default: "#333333" },
      barWidth: { type: Number, min: 40, max: 1000, default: 256 },
      barHeight: { type: Number, min: 2, max: 100, default: 8 },
      barRadius: { type: Number, min: 0, max: 50, default: 4 },
      loadingText: { type: String, maxlength: 200, default: "" },
      arCameraUrl: { type: String, default: "" },
      trackerUrl: { type: String, default: "" },
      opencvUrl: { type: String, default: "" },
      targetImageUrl: { type: String, default: "" },
      targetImageName: { type: String, trim: true, maxlength: 100, default: "" },
      trackerPackage: { type: String, enum: ["custom", "nido"], default: "custom" },
      targetImages: [{ name: { type: String, required: true }, url: { type: String, required: true } }],
    },
    viewerType: {
      type: String,
      enum: ["basic", "image", "world", "assets3d"],
      default: "basic",
      required: true,
    },
    activeBuildId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Build",
      default: null,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      required: true,
    },
    deletedAt: { type: Date, default: null },
    purging: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Game", gameSchema);
