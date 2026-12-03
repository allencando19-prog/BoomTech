const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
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
