const Game = require("../models/Game");
const Build = require("../models/Build");
const { cleanupGameAssets } = require("./gameFiles");
const { removeBuildFiles } = require("./buildFiles");
const { recordAudit } = require("./audit");

const hour = 60 * 60 * 1000;
const retention = 30 * 24 * hour;
const system = { _id: "000000000000000000000000", name: "System", email: "Recycle Bin cleanup" };

async function purge(Model, candidate, actor) {
  const game = Model === Game;
  const parentInBin = () => !game && candidate.gameId &&
    Game.exists({ _id: candidate.gameId, deletedAt: { $ne: null } });
  const grouped = "Delete the game and its builds together from the Games tab.";
  if (await parentInBin()) return grouped;

  const builds = game ? await Build.find({ gameId: candidate._id }) : [candidate];
  const references = { activeBuildId: { $in: builds.map(build => build._id) } };
  if (game) references._id = { $ne: candidate._id };
  if (builds.length && await Game.exists(references)) {
    return "A game still uses this build. Change its active build before deleting.";
  }

  // Match the exact deletion and revision so a restore or competing worker wins safely.
  if (!candidate.deletedAt) return "Item unavailable.";
  const filter = { _id: candidate._id, deletedAt: candidate.deletedAt, updatedAt: candidate.updatedAt };
  const item = await Model.findOneAndUpdate(filter, { purging: true }, { new: true });
  if (!item) return "Item changed. Refresh the Recycle Bin.";
  if (await parentInBin()) {
    if (!candidate.purging) await Model.updateOne({ _id: item._id, updatedAt: item.updatedAt }, { purging: false });
    return grouped;
  }

  if (game) {
    for (const build of builds) removeBuildFiles(build);
    cleanupGameAssets(item.assets || {});
    await Build.deleteMany({ gameId: item._id });
  } else {
    removeBuildFiles(item);
  }
  const result = await item.deleteOne();
  if (result.deletedCount) {
    await recordAudit(actor, "purge", game ? "game" : "build", {
      id: item.id, name: game ? item.title : `Build ${item.version}`,
    });
  }
  return null;
}

async function purgeExpired(now = Date.now()) {
  const cutoff = new Date(now - retention);
  for (const Model of [Game, Build]) {
    const expired = Model.find({ deletedAt: { $ne: null, $lte: cutoff } }).cursor();
    for await (const item of expired) {
      try {
        await purge(Model, item, system);
      } catch (error) {
        console.error("Recycle Bin cleanup failed for", item.id, error);
      }
    }
  }
}

function startRecycleBinCleanup() {
  async function run() {
    try {
      await purgeExpired();
    } catch (error) {
      console.error("Recycle Bin cleanup failed:", error);
    } finally {
      setTimeout(run, hour).unref();
    }
  }
  void run();
}

module.exports = { purge, purgeExpired, startRecycleBinCleanup };
