const mongoose = require("mongoose");

const buildSchema = new mongoose.Schema(
  {
    gameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Game",
      required: true,
      index: true,
    },
    version: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    dataUrl: { type: String, required: true },
    wasmUrl: { type: String, required: true },
    frameworkUrl: { type: String, required: true },
    loaderUrl: { type: String, required: true },
    brUrl: { type: String, default: "" },
    streamingAssetsUrl: { type: String, default: "" },
    streamingAssets: [{ path: { type: String, required: true }, url: { type: String, required: true } }],
    status: {
      type: String,
      enum: ["draft", "ready", "archived"],
      default: "draft",
      required: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Build", buildSchema);
