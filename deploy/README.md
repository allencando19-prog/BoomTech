# Deploying Scene to the Ubuntu VPS

This setup uses PM2 to manage the Express process and PM2's release-based deploy command to publish code. It creates a new release and switches the `current` symlink; it does not run `git pull` inside the live release. The deployment reads `main` from the GitHub repository.

The Vite client is built into `client/dist`. Nginx serves those static files and forwards `/api` requests to Express on `127.0.0.1:5000`.

## Values used by this setup

- VPS: `188.166.251.150`
- Hostname: `internship-2026-a.boomtech.co`
- Linux account: `boom`
- App base directory: `/var/www/scene`
- PM2 process name: `scene`
- Git branch: `main`

The Nginx config uses this hostname on port 80. DNS must resolve it to `188.166.251.150`, and Certbot must configure HTTPS before secure sign-in will work. The server sets session cookies as `Secure` in production.

## 1. Prepare Ubuntu

Create a dedicated deployment account and install Nginx, Git, and Node.js. This Vite version requires Node.js 20.19+ or 22.12+; use a supported Node 22 LTS release.

```bash
sudo adduser --disabled-password --gecos "" boom
sudo apt update
sudo apt install -y nginx git curl
curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh
sudo -E bash /tmp/nodesource_setup.sh
sudo apt install -y nodejs
node --version
npm --version
sudo mkdir -p /var/www/scene
sudo chown boom:boom /var/www/scene
```

Install PM2 globally, then run it as the `boom` account:

```bash
sudo npm install --global pm2
pm2 --version
```

Make sure `/var/www/scene` is writable by `scene` and readable by Nginx (`www-data`). Keep MongoDB bound to localhost if it runs on this VPS, or use a managed MongoDB URI. Do not expose MongoDB's port publicly.

Allow SSH and Nginx traffic in the VPS firewall and any provider firewall. Before enabling UFW, allow SSH so you do not lock out your connection:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw status
```

Do not expose the Node or MongoDB ports publicly. If you previously opened port 8080, check `sudo ufw status numbered` after confirming the domain works over HTTPS and delete the 8080 rule by its displayed number.

## 2. Set up SSH access

The deployment uses SSH to clone the repository. The VPS needs a read-only GitHub deploy key for BoomTech, while your workstation separately needs an SSH key for connecting to the VPS as `boom`.

On Ubuntu, create the SSH folder for the VPS login key, then put the workstation's public key in `authorized_keys`:

```bash
sudo install -d -o boom -g boom -m 700 /home/boom/.ssh
sudo -u boom nano /home/boom/.ssh/authorized_keys
sudo chown boom:boom /home/boom/.ssh/authorized_keys
sudo chmod 600 /home/boom/.ssh/authorized_keys
```

From the workstation, set `DEPLOY_SSH_KEY` if the key for VPS access is not `~/.ssh/id_ed25519`. Set `DEPLOY_USER`, `DEPLOY_HOST`, or `DEPLOY_REF` to override the defaults in `ecosystem.config.cjs`.

Create a dedicated GitHub key on the VPS so it remains separate from other repositories' deploy keys:

```bash
ssh-keygen -t ed25519 -C "scene-boomtech-deploy" -f ~/.ssh/github_scene
cat ~/.ssh/github_scene.pub
```

Add that public key in the BoomTech repository under **Settings → Deploy keys** with write access disabled. Then create an SSH host alias:

```bash
nano ~/.ssh/config
```

Add:

```sshconfig
Host github-scene
  HostName github.com
  User git
  IdentityFile ~/.ssh/github_scene
  IdentitiesOnly yes
```

Protect the key/config and verify access to the repo and `main` branch:

```bash
chmod 600 ~/.ssh/github_scene ~/.ssh/config
ssh -T git@github-scene
git ls-remote git@github-scene:allencando19-prog/BoomTech.git refs/heads/main
```

## 3. Prepare and deploy the app

Run these commands from the repository root on your workstation. Install PM2 locally if needed (`npm install --global pm2`).

```bash
pm2 deploy ecosystem.config.cjs staging setup
```

After setup, create `/var/www/scene/shared/.env` on the VPS using [scene.env.example](scene.env.example) as a template. Set a real MongoDB URI, a private random JWT secret, private administrator credentials, `CLIENT_ORIGIN=https://internship-2026-a.boomtech.co`, `UPLOAD_DIR=/var/www/scene/shared/uploads`, and the required `MAX_BUILD_FILE_MB`. Uploaded Unity WebGL build files use this shared directory so they survive release changes. Protect the file:

```bash
chmod 600 /var/www/scene/shared/.env
mkdir -p /var/www/scene/shared/uploads
```

Generate a JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. The sample MongoDB URI works only if MongoDB is installed locally on the VPS; otherwise use the URI for your managed database.

Then deploy:

```bash
pm2 deploy ecosystem.config.cjs staging
```

The deploy hook links the shared environment file, installs server and client dependencies from their lockfiles, runs `migrate` if the server package defines that script, builds the Vite client, starts/restarts the PM2 process named `scene`, and saves the PM2 process list.

To inspect it:

```bash
pm2 status
pm2 logs scene
```

To roll back to the previous release:

```bash
pm2 deploy ecosystem.config.cjs staging revert 1
```

## 4. Install Nginx config

After the first successful deployment, install the site config:

```bash
sudo cp /var/www/scene/current/deploy/nginx/scene.conf /etc/nginx/sites-available/scene
sudo install -m 644 /var/www/scene/current/deploy/nginx/security-headers.conf /etc/nginx/snippets/scene-security-headers.conf
sudo ln -sfn /etc/nginx/sites-available/scene /etc/nginx/sites-enabled/scene
sudo nginx -t
sudo systemctl reload nginx
```

The Nginx config serves the domain over HTTP initially. Confirm DNS points to the VPS, then install a TLS certificate:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d internship-2026-a.boomtech.co
```

Certbot updates the Nginx site for HTTPS. After it succeeds, open `https://internship-2026-a.boomtech.co`. If you created or changed `scene.env` after starting the app, restart it so it reads the configured origin:

```bash
pm2 restart scene --update-env
```

## 5. Start PM2 at boot

As the `boom` account, run `pm2 startup systemd`, follow the exact `sudo` command PM2 prints, then run:

```bash
pm2 save
```

This creates PM2's systemd startup unit. There is no separate `scene.service` in this setup.

## Subsequent deployments

Push the intended commit to `main`, then run `pm2 deploy ecosystem.config.cjs staging` from the repository root. PM2 creates a release from the selected Git revision and switches `current` after the release steps succeed. Add a migration script to the server package when a data/index change is needed; deployments otherwise skip the migration command.

## Routine operations

Run deployment commands from the repository root on your workstation. Run PM2 and service commands on the VPS as `boom` unless they explicitly use `sudo`.

### Backend or frontend code changed

Commit and push the intended changes to `main`, then deploy:

```bash
pm2 deploy ecosystem.config.cjs staging
```

This creates a release, installs the server and client dependencies, builds the client, switches the active release, and restarts `scene`. It also runs `npm run --if-present migrate`; that is a no-op until a migration script is added to the server package.

### Server `.env` changed

Edit the shared environment file on the VPS:

```bash
nano /var/www/scene/shared/.env
pm2 restart scene --update-env
```

The server reads this file at startup. Do not commit it. Changes to `VITE_` client variables are build-time values, so commit/deploy them to rebuild the Vite client.

### Nginx config changed

For the security headers update, deploy the code first, then install the snippet on the VPS:

```bash
sudo install -m 644 /var/www/scene/current/deploy/nginx/security-headers.conf /etc/nginx/snippets/scene-security-headers.conf
sudo nano /etc/nginx/sites-available/scene
```

Inside the existing HTTPS `server` block, add this line. Also add it inside any location that defines its own `add_header`, including the three bundled Brotli locations:

```nginx
include /etc/nginx/snippets/scene-security-headers.conf;
```

Keep the existing Certbot certificate paths and HTTPS settings. Replacing the live site file with the initial HTTP template would remove those settings. Future header updates only need the snippet copied again and Nginx reloaded.

The snippet adds all six headers from the security report to successful and error responses. HSTS covers this hostname without opting other subdomains into HTTPS. The permissions policy allows this site's camera, location, and motion sensors for AR while disabling microphone, payment, and USB access. CSP allows same-origin uploads, blob workers/media, and inline styles. It retains `unsafe-eval` for older Unity/OpenCV JavaScript, but blocks inline scripts and external resource origins. Uploaded builds that fetch external services need those specific origins reviewed and added before use. The bundled standalone Nido HTML has inline scripts and should be launched through the application's tracker page instead.

After editing `/etc/nginx/sites-available/scene`, validate and reload Nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Verify the headers on both public and administrator pages:

```bash
curl -sSI https://internship-2026-a.boomtech.co/
curl -sSI https://internship-2026-a.boomtech.co/admin
curl -sSI https://internship-2026-a.boomtech.co/api/games
curl -sSI https://internship-2026-a.boomtech.co/nido_demo_build/Build/Build.wasm.br
```

Check that the compressed file still has `Content-Encoding: br` and `Content-Type: application/wasm`. Then test sign-in, thumbnails, and one working image/world tracker on a phone. The security scanner results will change only after installing the snippet and reloading Nginx. PM2 deployment alone does not update Nginx.

### Check app status and logs

```bash
pm2 status
pm2 logs scene
```

### Roll back the application release

```bash
pm2 deploy ecosystem.config.cjs staging revert 1
```

This switches application code to the previous release. It does not reverse database changes made by a migration.

The configuration does not SSH to the VPS, install Ubuntu packages, edit Nginx, configure DNS, or create MongoDB. Those are one-time steps in this guide.
