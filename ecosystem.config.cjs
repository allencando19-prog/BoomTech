const os = require("node:os");
const path = require("node:path");

const appBase = "/var/www/scene";
const sshKey = (
  process.env.DEPLOY_SSH_KEY || path.join(os.homedir(), ".ssh", "id_ed25519")
).replaceAll("\\", "/");

module.exports = {
  apps: [
    {
      name: "scene",
      cwd: appBase,
      script: "current/server/index.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env_staging: {
        NODE_ENV: "production",
        PORT: "5000",
        UPLOAD_DIR: `${appBase}/shared/uploads`,
      },
    },
  ],

  deploy: {
    staging: {
      user: process.env.DEPLOY_USER || "boom",
      host: process.env.DEPLOY_HOST || "188.166.251.150",
      key: sshKey,
      ref: process.env.DEPLOY_REF || "origin/main",
      repo: "git@github-scene:allencando19-prog/BoomTech.git",
      path: appBase,
      "post-setup": `mkdir -p ${appBase}/shared/uploads`,
      "post-deploy": [
        `test -f ${appBase}/shared/.env`,
        `mkdir -p ${appBase}/shared/uploads`,
        `ln -sfn ${appBase}/shared/.env ${appBase}/.env`,
        `ln -sfn ${appBase}/shared/.env ${appBase}/current/server/.env`,
        `cd ${appBase}/current/server && npm ci --omit=dev && npm run --if-present migrate`,
        `cd ${appBase}/current/client && npm ci && npm run build`,
        `cd ${appBase} && pm2 startOrRestart current/ecosystem.config.cjs --env staging --update-env && pm2 save`,
      ].join(" && "),
    },
  },
};
