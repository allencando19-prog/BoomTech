# BoomTech

See [deploy/README.md](deploy/README.md) for the PM2 and Nginx VPS deployment setup.

## Content administration

The public dashboard at `/` lists published Unity WebGL games from MongoDB. Administrators sign in at `/admin` and can:

- create, edit, publish, and delete games;
- upload a Unity `.data`, `.wasm`, `.framework.js`, and `.loader.js` file set for each build, choosing the standard or `.br` version of each file;
- link multiple builds to a game and select one ready build for the public renderer; and
- create, edit, and delete administrator or guest user records.

Create a draft game first, upload its build under Build Management, then edit the game to select a linked ready build and publish it. Build files are stored in `UPLOAD_DIR`; production should set this to `/var/www/scene/shared/uploads` so files survive PM2 release changes. `MAX_BUILD_FILE_MB` controls the per-file upload limit.

Compressed build files are served with Brotli content encoding so the browser can load them. Existing standalone `.br` attachments remain stored with older builds.

Game Management generates a unique slug from the title and opens published games at `/viewer/<slug>`. Its Assets tab configures the loading screen and stores optional AR camera, tracker, and OpenCV JavaScript files for image and world tracker games. Those tracker files are stored with the game; running them inside the Unity build requires the game's own tracker integration.
