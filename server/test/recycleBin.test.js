const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Game = require("../models/Game");
const Build = require("../models/Build");
const AuditLog = require("../models/AuditLog");

test("30-day cleanup respects game groups, restored records and active builds", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bin-cleanup-"));
  process.env.UPLOAD_DIR = dir;
  const { purgeExpired, purge } = require("../utils/recycleBin");
  const now = Date.UTC(2026, 6, 1);
  const cutoff = now - 30 * 86400000;
  const recent = new Date(cutoff + 1);
  const due = new Date(cutoff);
  const logs = [];
  t.mock.method(AuditLog, "create", async entry => logs.push(entry));

  const games = [
    { _id: "old", deletedAt: due },
    { _id: "new", deletedAt: recent },
    { _id: "live", activeBuildId: "active" },
  ];
  const builds = [
    { _id: "child", gameId: "old" },
    { _id: "early", gameId: "new", deletedAt: due },
    { _id: "single", gameId: "live", deletedAt: due },
    { _id: "orphan", deletedAt: due },
    { _id: "active", gameId: "live", deletedAt: due },
    { _id: "young", deletedAt: recent },
  ];
  for (const build of builds) {
    build.dataUrl = "/api/uploads/" + build._id;
    fs.writeFileSync(path.join(dir, build._id), "fixture");
  }
  t.after(() => {
    for (const name of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, name));
    fs.rmdirSync(dir);
  });
  t.mock.method(Game, "exists", async filter => games.some(game => filter.activeBuildId
    ? filter.activeBuildId.$in.includes(game.activeBuildId) && game._id !== filter._id?.$ne
    : game._id === filter._id && game.deletedAt));
  t.mock.method(Build, "deleteMany", async ({ gameId }) => {
    for (const build of builds.slice()) if (build.gameId === gameId) builds.splice(builds.indexOf(build), 1);
  });
  for (const [Model, rows] of [[Game, games], [Build, builds]]) {
    t.mock.method(Model, "find", filter => {
      if (filter.gameId) return rows.filter(row => row.gameId === filter.gameId);
      assert.equal(filter.deletedAt.$lte.getTime(), cutoff);
      return { cursor: () => rows.filter(row => row.deletedAt && row.deletedAt <= filter.deletedAt.$lte) };
    });
    t.mock.method(Model, "findOneAndUpdate", async filter => {
      const row = rows.find(r => r._id === filter._id && r.deletedAt === filter.deletedAt);
      if (!row) return null;
      return { ...row, id: row._id, deleteOne: async () => {
        rows.splice(rows.indexOf(row), 1);
        return { deletedCount: 1 };
      } };
    });
  }
  assert.ok(await purge(Build, { _id: "young", deletedAt: due }));
  await purgeExpired(now);
  assert.deepEqual(games.map(row => row._id), ["new", "live"]);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["active", "early", "young"]);
  assert.deepEqual(logs.map(log => log.targetId).sort(), ["old", "orphan", "single"]);
});
