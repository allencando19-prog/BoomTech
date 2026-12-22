const mongoose = require("mongoose");

const buildSchema = new mongoose.Schema(
  {
    gameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Game",
      // A recovered build can outlive its original game.
      required() { return this.isNew; },
      index: true,
    },
    version: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    modelUrl: { type: String, default: "" },
    usdzUrl: { type: String, default: "" },
    oggUrl: { type: String, default: "" },
    dataUrl: { type: String, required() { return !this.modelUrl; } },
    wasmUrl: { type: String, required() { return !this.modelUrl; } },
    frameworkUrl: { type: String, required() { return !this.modelUrl; } },
    loaderUrl: { type: String, required() { return !this.modelUrl; } },
    brUrl: { type: String, default: "" },
    streamingAssetsUrl: { type: String, default: "" },
    streamingAssets: [{ path: { type: String, required: true }, url: { type: String, required: true } }],
    status: {
      type: String,
      enum: ["draft", "ready", "archived"],
      default: "draft",
      required: true,
    },
    deletedAt: { type: Date, default: null },
    purging: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Build", buildSchema);
