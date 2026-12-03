const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, sparse: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    assets: {
      logoUrl: { type: String, default: "" },
      backgroundColor: { type: String, default: "#111216" },
      alignment: { type: String, enum: ["top", "center", "bottom"], default: "center" },
      fillColor: { type: String, default: "#ffd447" },
      emptyColor: { type: String, default: "#333333" },
      barWidth: { type: Number, min: 40, max: 1000, default: 256 },
      barHeight: { type: Number, min: 2, max: 100, default: 8 },
      loadingText: { type: String, maxlength: 200, default: "" },
      loadingFont: { type: String, enum: ["Arial", "Calibri", "Georgia", "Times New Roman", "Verdana", "Tahoma", "Trebuchet MS", "Courier New", "Garamond", "Comic Sans MS", "Impact"], default: "Arial" },
      arCameraUrl: { type: String, default: "" },
      trackerUrl: { type: String, default: "" },
      opencvUrl: { type: String, default: "" },
    },
    viewerType: {
      type: String,
      enum: ["basic", "image", "world"],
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
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Game", gameSchema);
