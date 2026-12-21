# SecretBox

SecretBox is a cafe menu and price tracker. React shows drink sizes and prices, compares cafe menus, and supports JSON menus, legacy text imports, and manual menu edits.

## One service

A single Python / FastAPI process serves the built React website, authentication, menus, price comparisons, chat messages, and menu imports. Everything uses port 8000. Java and a running Vite server are no longer required.

## Run locally on Windows

Use Python 3.10+ and Node.js compatible with the project's Vite version. Node.js is used only to build the website; it is not a separate running service.

With your Python virtual environment activated, run from the repository folder:

```powershell
python -m pip install -r requirements.txt
python start.py
```

On the first start, the launcher installs frontend dependencies with `npm ci` if needed and builds the website. Later starts reuse the build unless frontend files have changed. To force a rebuild, run `python start.py --build`.

Open `http://127.0.0.1:8000/secretbox/` and create an account or sign in. API docs are at `http://127.0.0.1:8000/docs`. Press `Ctrl+C` to stop the service.

You can also choose **Continue as guest** without entering credentials. Guest mode reads the bundled `objects/*_menu.json` snapshot and compares prices entirely in the browser, including on GitHub Pages when the API is unavailable. It shows a saved-menu notice; it does not claim these prices are live. Guest mode persists for the current browser tab and offers **Sign in** to return to authentication. Menu editing and team chat require an account.

The launcher generates a temporary `SECRET_KEY` when none is set. Set a persistent `SECRET_KEY` in the environment to keep sessions valid across restarts.

Host and port can be configured with `--host` / `--port` or the `HOST` / `PORT` environment variables. For example:

```powershell
python start.py --host 0.0.0.0 --port 8000
```

## Cafe map

The **Map** tab shows cafe branches on an [OpenLayers](https://openlayers.org/) map with OpenStreetMap tiles. All branches are drawn in **one vector layer**; a point (or a list entry) opens the branch page (`#/branch/<id>`).

Branches are stored in the SQLite table `branches` (`id, shop, city, address, lat, lon`) and served as GeoJSON by the public endpoint `GET /api/branches` (optional `?city=`). On startup the server adds any branch from `backend/branches_seed.json` that is missing from the table; rows you edit in the database are kept. The same JSON file is bundled into the site as a fallback, so guest mode and a sleeping server still show the map.

To add or update branches in bulk, prepare a JSON list like the seed file and run from the repository folder:

```bash
python import_branches.py my_branches.json             # adds new ids, keeps existing rows
python import_branches.py my_branches.json --overwrite # also replaces rows with the same id
```

There is deliberately no public write endpoint. On hosts with a temporary disk (Render free tier) the database is recreated on restart and only the seed file is restored, so use a persistent database for edits that must survive. After pulling this change, run `npm ci` in `secretbox-ui` once if `node_modules` already exists.

## JSON menu storage

Each cafe has one UTF-8 JSON file in `objects/`, for example `Slon_menu.json`:

```json
{
  "currency": "KZT",
  "items": [
    {"name": "Latte", "size_ml": 350, "price": 1190},
    {"name": "Tea", "size_ml": null, "price": 590}
  ]
}
```

Prices are positive integers in tenge. `size_ml` is the volume in millilitres, or `null` when unknown. The filename identifies the cafe. The catalog and analytics read only `*_menu.json` files. Edits are validated and saved as formatted JSON using atomic file replacement; the previous menu is not truncated if writing fails. Update timestamps remain in SQLite.

The website editor shows JSON and accepts `.json` uploads. Both JSON and legacy text imports are saved in this same JSON format. Saving replaces the entire menu; version history is not retained.

To convert older menu files using the provided code, run from the repository folder:

```powershell
python convert_menus.py
```

This validates all `*_menu.txt` inputs and creates matching JSON files. Existing JSON with different contents is never overwritten. To remove the old files after verifying the saved JSON:

```powershell
python convert_menus.py --remove-source
```

Use `--directory PATH` to convert another folder. The bundled menus have already been converted.

## Legacy text imports

These text formats are still accepted by the upload control and import endpoint:

```text
Americano 250 ml — 890 ₸
Latte — 1190 ₸
```

```text
Americano | 250 ml | 890
Latte | 0.35 l | 1190
Tea | | 590
```

Sizes may use `ml`, `мл`, `l`, or `л`. Blank sizes remain unlisted. Imports must be UTF-8, at most 2 MB, and contain 1–1000 valid drinks. Invalid imports do not replace the menu.

Automatic monitoring of cafe websites is not configured. The chat stores user messages; an AI model is not connected.

## API overview

- `POST /register`, `POST /login`
- `GET /coffee-shops`
- `GET /menu/{shop_name}`, `PUT /menu/{shop_name}` (JSON)
- `PUT /api/menus/{shop_name}` (UTF-8 JSON or legacy text import)
- `GET /analytics/compare`
- `GET /chat`, `POST /chat`
- `GET /health`

Cafe, chat, analytics, and menu-update endpoints require a bearer token. Data defaults to `objects/` and `users.db`; `SECRETBOX_DATA_DIR` and `SECRETBOX_DB_FILE` can override these paths.

## Development and deployment

### Code layout

- `main.py` assembles the FastAPI routers, initializes the database on startup, and serves the website.
- `backend/config.py`, `database.py`, and `schemas.py` contain settings, database setup/connections, and request models.
- `backend/auth.py`, `menus.py`, `analytics.py`, and `chat.py` contain the corresponding API features.
- `backend/menu_parser.py` contains shared menu parsing and import validation.
- `backend/menu_storage.py` reads validated JSON and writes it atomically; `convert_menus.py` converts legacy files.
- `secretbox-ui/src/App.jsx` composes the application screens.
- `secretbox-ui/src/pages/` contains authentication, catalog, analytics, and chat screens.
- `secretbox-ui/src/components/` contains the brand, header, overview, navigation, and menu editor.
- `secretbox-ui/src/hooks/useWorkspace.js` manages shared state and data loading; `api.js` configures HTTP requests and `utils/` contains formatting, session, and sorting helpers.

Run backend integration checks with `python -m unittest test_single_service -v`. They use a temporary database and menu directory. Run frontend checks with `npm.cmd --prefix secretbox-ui run lint` and `npm.cmd --prefix secretbox-ui run build`.

### Running and hosting

For optional frontend hot reload, run `npm.cmd run dev` in `secretbox-ui` alongside the API. Vite proxies API requests to port 8000. This is only a development option; normal use needs just `python start.py`.

For a single-service deployment, build the frontend during deployment and run `python start.py --host 0.0.0.0`. Include `secretbox-ui/dist` in the deployment artifact. Node.js is unnecessary at runtime when the build is current. Persist the database and menu files across deployments.

The existing GitHub Pages workflow remains an alternative static deployment. It sets `VITE_API_URL` to the separately hosted Python API; redeploy that API to include the new import endpoint. The normal local single-service build uses its own origin.

For `https://the-fabulous.github.io/secretbox/`, select **Settings → Pages → Source → GitHub Actions** and run **Deploy website to GitHub Pages**. The optional repository variable `VITE_API_URL` overrides the Render API address. Changes to bundled menu JSON also trigger a Pages build.

The API must be redeployed separately from GitHub Pages. On Render, use `pip install -r requirements.txt` as the build command and `uvicorn main:app --host 0.0.0.0 --port $PORT` as the start command for an API-only deployment. Set a persistent `SECRET_KEY`. If `CORS_ORIGINS` is configured there, include `https://the-fabulous.github.io` (the origin, without `/secretbox/`); otherwise the new default already allows it. Check `/health` and a browser preflight to `/login` after deployment. An old API without `/health` or one returning `Disallowed CORS origin` needs updating before account sign-in works from Pages.

The old `price-updater/` Java source is retained as legacy code and is not used by the application.


## Email sign-in with Supabase Auth (optional)
- Create or select a dedicated Supabase project, enable Email authentication and keep Confirm email on. Set the Auth Site URL to https://the-fabulous.github.io/secretbox/ and allow that exact URL under Redirect URLs.
- GitHub Pages points to the dedicated SecretBox Supabase project. To switch projects, override VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as Actions repository variables and re-run Deploy website to GitHub Pages. For local development set both variables in secretbox-ui/.env.local and add http://localhost:5173/secretbox/ to Redirect URLs if needed.
- Only sb_publishable_ keys are supported. Do not place a secret or service-role key in frontend config. A local build without both variables keeps the existing sign-in.
- Public signup is off until custom SMTP is configured. When ready, enable email signups in Supabase and set the Actions variable VITE_SUPABASE_PUBLIC_SIGNUP=true. Until then, create test or invited accounts in Auth Users. Before enabling public signup, verify confirmation, sign-in, page reload, sign-out and password recovery with one test address outside the Supabase team. Do not enable link tracking on auth emails. Open confirmation and password recovery links in the same browser that requested them. Guest mode remains available.
- Email accounts are read-only and receive no access to edit menus or branches, or use the team chat. Existing team accounts are not migrated or linked. Team sign-in remains separate and needs a working SecretBox API and CORS configuration.
