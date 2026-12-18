# BoomTech

See [deploy/README.md](deploy/README.md) for the PM2 and Nginx VPS deployment setup.

## Content administration

The public dashboard at `/` lists published Unity WebGL games from MongoDB. Administrators sign in at `/admin` and can:

- create, edit, publish, and delete games;
- upload a Unity `.data`, `.wasm`, `.framework.js`, and `.loader.js` file set for each build; the first three also accept `.br` or `.unityweb` compressed versions;
- link multiple builds to a game and select one ready build for the public renderer; and
- create, edit, and delete administrator or guest user records; and
- review administrator sign-ins, sign-outs, and content changes under Audit Logs.

Audit Logs records new activity after this feature is deployed; earlier actions are not backfilled.

Create a draft game first, upload its build under Build Management, then edit the game to select a linked ready build and publish it. Build files are stored in `UPLOAD_DIR`; production should set this to `/var/www/scene/shared/uploads` so files survive PM2 release changes. `MAX_BUILD_FILE_MB` controls the per-file upload limit.

Published demos open on mobile phones. On desktop, each game URL shows a QR code linking to that game's slug URL so visitors can scan it with their phone. Admin Image Tracker previews remain available on desktop.

Game Management generates a downloadable QR code for each game. The code uses the game's slug in its viewer URL on the site where the admin page is open; download it from the deployed site for public sharing. Changing a game's title can change its slug, so download a new QR code after renaming it.

Published image tracker games open at `/image-tracker/<slug>` (the stable game ID also works). The page asks visitors to **Allow access** to their camera. In Game Management, upload a target image and either upload the OpenCV, AR Camera, and Image Tracker JavaScript files or select **Bundled Nido tracker** under Assets → Scripts. The bundled option uses the scripts from the working Nido test package while retaining the game's own target image and selected Unity build. The target name must match the name expected by that Unity build. Tracker scripts may expose `window.BoomTechImageTracker.start({ video, unityInstance, game })`, or use the legacy `ARCamera` and `ImageTracker` classes from the Selecta WebGL template. The Selecta game includes its original target image as a fallback until one is uploaded through Game Management. The Unity build must support a transparent background. Camera access requires HTTPS or localhost.

`/image-tracker-test` runs the bundled Nido build, tracker scripts, targets, and video as a standalone comparison. It does not use any saved game or build record. Its compressed Unity files need the Brotli headers in `client/vite.config.js` locally and `deploy/nginx/scene.conf` in production.

Admins can click **Preview** on any Image Viewer game in Game Management to inspect the page and camera before uploading files. This admin-only preview shows only the camera and does not load Unity or run tracker scripts; the public page still requires a published game with a ready build.

Compressed `.br` build files are served with Brotli content encoding. `.unityweb` build files use gzip or Brotli encoding according to their file content. Existing standalone `.br` attachments remain stored with older builds.

Game Management generates a unique slug from the title and opens published games at `/viewer/<slug>`. Its Assets tab configures the loading screen and stores optional AR camera, tracker, and OpenCV JavaScript files for image and world tracker games. Those tracker files are stored with the game; running them inside the Unity build requires the game's own tracker integration.
