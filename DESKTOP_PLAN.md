# Desktop app plan (Electron, macOS)

The goal is a Mac desktop app built from the same code as the web app. The web app does not go away: `npm run dev`, `npm start` and `docker compose up` keep working exactly as they do today. The desktop app is an **extra build target**, not a replacement.

**Scope for now:** macOS only (Apple Silicon first), run from source with `npm run desktop` (see [DESKTOP_SETUP.md](DESKTOP_SETUP.md)). The `.dmg` from D3 stays available through `npm run desktop:dist` but is optional and not the way the app is shared. Windows and Linux are on the [ROADMAP](ROADMAP.md).

---

## 1. Two versions, one codebase

| | Web version (today, unchanged) | Desktop version (new) |
|---|---|---|
| How you run it | `npm run dev`, `npm start`, or `docker compose up` | Double-click **Engineering Notes.app** |
| UI | React + Vite build in a browser tab | The same React build in an Electron window |
| Server | `server/main.ts` in Node or Docker | The same server code, started inside Electron's main process |
| Tracker storage | Postgres (`npm run db`, or `DATABASE_URL`) | The same Postgres as the web app (changed 2026-12-20; it used a JSON file in Application Support before) |
| AI settings | `.env` in the project folder | `.env` in the same Application Support folder |
| Study content | Bundled by Vite, plus `content/` on disk for memory | Same: bundled by Vite, plus `content/` shipped inside the app |

**Why this is a small change:** the server already has a JSON-file storage path (`fileRepo` in `server/repo.ts`, `fileVectors` in `server/memory/vectors.ts`). Postgres is optional today, so the desktop app does not need a database migration. It uses the file storage that already exists, pointed at the Mac's app data folder.

**Shared code rule:** everything in `src/`, `content/` and `server/` stays shared. Only a new `desktop/` folder is desktop-only. Any change to shared code must keep the web version working.

---

## 2. How the desktop app works

1. **Electron starts** and runs `desktop/main.ts` in the main process, which is Node.js.
2. Main sets the paths **before** loading the server: `TRACKER_DATA_DIR` and `AI_ENV_FILE` point into Application Support, and `DATABASE_URL` is removed so the app always uses file storage.
3. Main **starts the existing HTTP server** on `127.0.0.1:51880`, away from the web version's 5180. The port stays the same between launches because the page's localStorage belongs to its origin; a random port made the app forget the theme and view settings every launch (changed 2026-12-20, `desktop/port.ts`).
4. Main opens a `BrowserWindow` and loads `http://127.0.0.1:<port>`. The React app's `fetch('/api/...')` calls keep working unchanged because the page and the API share an origin.
5. The renderer (Chromium) shows the React app with `contextIsolation: true`, `nodeIntegration: false` and `sandbox: true`. A tiny preload script exposes only `window.desktop = { isDesktop: true }`.

Why a local server instead of rewriting the API as Electron IPC: the existing HTTP handlers (`trackerHandler`, `aiHandler`, `serveStatic`) work as they are. Rewriting them as IPC would fork the code between web and desktop, which is exactly what this plan avoids.

---

## 3. Phases

Each phase ends with something you can run.

### D0. Make the server reusable (shared code, web stays the same)

- [x] Move the body of `server/main.ts` into `server/app.ts`: `startServer({ port, host, distDir, contentDir })` returns the listening server and its URL.
- [x] `server/main.ts` becomes a thin caller with today's defaults (`PORT`, `HOST`, `resolve('dist')`). Behaviour unchanged.
- [x] Remove the remaining working-directory assumptions:
  - `resolve('dist')` in `server/main.ts` becomes a parameter.
  - `aiHandler(repo, contentDir)` passes the content folder to `memory()`, whose default is now `NOTES_CONTENT_DIR`, then `resolve('content')`.
  - `pickRepo`, `pickVectors` and `envFile` already honour `TRACKER_DATA_DIR` and `AI_ENV_FILE`. No change needed.
- [x] **Check:** `npm run check` passes and `npm start` serves the app and APIs as before. `docker compose up` was not run; the Dockerfile copies all of `server/`, so it picks up `app.ts`.

### D1. Electron shell in dev mode

- [x] Add dev dependencies: `electron` (45.8.2) and `esbuild`. `electron-builder` is added in D3.
- [x] Create `desktop/main.ts` (window, links, single instance, Dock reopen), `desktop/menu.ts` and `desktop/preload.ts`.
- [x] `desktop/build.mjs` (`npm run desktop:compile`) bundles `desktop/main.ts` with esbuild into `desktop/out/main.mjs`, and the preload into `desktop/out/preload.cjs`. Bundling the server code into main happens in D2, once main imports it.
- [x] Dev mode: `npm run desktop:dev` (`desktop/dev.mjs`) runs Vite as usual (it already serves the API through `server/vitePlugin.ts`) and opens Electron at its URL (5180, or the next free port). React hot reload keeps working.
- [x] Add a standard **macOS app menu** with the Edit menu (Undo, Cut, Copy, Paste, Select All). Without it, Cmd+C and Cmd+V do nothing in an Electron window.
- [x] **Check:** the app opens in its own window, notes render, `/api/tracker` answers, and `window.desktop` is set while `require` is not. In dev mode the tracker uses `./data`, as `npm run dev` does. `npm run check:source` now covers `desktop/` too.

### D2. Production mode: self-contained app

- [x] Without `DESKTOP_DEV_URL`, main calls `startServer()` itself on `127.0.0.1`, port 0. `desktop/paths.ts` finds `dist/` and `content/` in the repo, or in the app's Resources folder once packaged (D3).
- [x] Data folder: `app.getPath('userData')` (`~/Library/Application Support/Engineering Notes/`, named by `productName` in `package.json`), holding `tracker.json`, `vectors.json` and `.env`. `DATABASE_URL` is removed, so desktop never uses Postgres.
- [x] The build swaps `server/pgRepo.ts` and `server/memory/pgVectors.ts` for `desktop/noPostgres.ts`, so the app does not need the `pg` driver.
- [x] **PATH for GUI apps** (`desktop/shellPath.ts`): reads the login shell's PATH at startup, so `claude` and `ollama` are found when the app is opened from Finder or the Dock.
- [x] Links: `setWindowOpenHandler` plus `will-navigate` open external links in your default browser (done in D1).
- [x] Single instance: a second launch focuses the existing window (done in D1).
- [x] Window size and position are remembered in `window.json` (`desktop/windowState.ts`), falling back to size only if that display is gone.
- [x] Menu: **File › Open Data Folder** (Cmd+Shift+D) shows the data folder in Finder (`./data` in `desktop:dev`). Reload is under View.
- [x] Errors at startup show a dialog instead of a blank window.
- [x] `npm run desktop:start` builds the UI and main, then opens the self-contained app (no Vite).
- [x] **Check:** with no Vite running, the app served itself on a random port, the Track page reported `Application Support/Engineering Notes/tracker.json`, AI memory and settings pointed at the same folder, the window position was saved on quit, and from a bare Finder-style PATH `claude` was found. Not checked: AI calls end to end, the Dock reopen and the menu item clicks. Ollama is not installed on this Mac.

### D3. Package as a Mac app

- [x] `desktop/electron-builder.yml`: `appId` `com.aniketsolanki.engineeringnotes`, `productName` `Engineering Notes`, a `dmg` for `arm64`, category Productivity, dark mode support.
- [x] `desktop/build.mjs` now bundles every npm package the main process uses (`pg` and the rest) into `main.mjs`, so `app.asar` holds only `main.mjs`, `preload.cjs` and `package.json`, with no `node_modules`.
- [x] `extraResources`: `dist/` and `content/` as plain folders in the app's Resources, where `desktop/paths.ts` looks.
- [x] App icon: `desktop/icon.svg` (the favicon on the macOS icon grid), turned into `desktop/icon.icns` by `desktop/make-icon.sh`, which uses `desktop/render-icon.swift` so the corners stay transparent.
- [x] `npm run desktop:dist` (`desktop/dist.mjs`) builds in a temp folder and copies the `.dmg` to `release/`. The temp folder is needed because iCloud adds extended attributes to files on the Desktop, and `codesign` refuses them.
- [x] `desktop/out/` and `release/` are git-ignored (done in D1).
- [x] **Signing:** ad hoc (`identity: "-"`), checked with `codesign --verify --deep --strict`. A downloaded copy on another Mac needs right-click › **Open** the first time, because it is not notarized.
- [x] **Check:** the packaged app, opened with `open` the way Finder does, served itself on a random port, the Track page saved to Application Support, and a DSA note rendered. Size: about 270 MB for the `.app` and 117 MB for the `.dmg`. Not checked: installing from the DMG into Applications.

### D4. Desktop polish

- [x] **Voice:** Electron's Chromium exposes `webkitSpeechRecognition`, but it fails with a `network` error because Electron does not ship Google's speech service key. For the first release, `useSpeech.ts` reports `supported: false` when `window.desktop` is set, so voice controls hide cleanly. A real fix comes later: an on-device macOS speech helper, or local Whisper, plus `NSMicrophoneUsageDescription` in `Info.plist`.
- [x] **Bring existing data in:** **File › Import tracker.json…** (`desktop/menu.ts`, `desktop/importTracker.ts`) checks the chosen file with the same `parseTracker` the API uses, asks before overwriting, keeps the old file as `tracker.backup-<time>.json`, writes the new one with a higher `rev` (so a save in flight from the window is refused, not lost) and reloads the window. `fileRepo` reads from disk on every request, so no restart is needed. Postgres users export first with `npm run tracker:export [-- <file>]` (`scripts/export-tracker.ts`).
- [x] The Settings page already shows where data is stored (`repo.where`), and on desktop that is the Application Support path (seen in the D2 check). No change needed.
- [x] `titleBarStyle: 'hiddenInset'` with the traffic lights centred on the 52px header. `src/main.tsx` puts `is-desktop` on `<html>` when `window.desktop` is set, and `src/app/desktop.css` (all rules scoped to it) makes the header the drag area, keeps its controls clickable and moves the brand right of the traffic lights. The web version is unchanged.
- [x] **Check:** `npm run check` and `npm run desktop:compile` pass. The import logic was tested in Node: bad JSON and wrong shapes refused, backup made, `rev` bumped. The export script worked in file mode. In the running app, the page read back `is-desktop`, the drag regions, the button position (18, 19) and the brand clear of the buttons. Not checked: the traffic lights and a window drag seen on screen, the import menu clicked in the running app, and export from a real Postgres.

### Later (not now)

- Notarization and Developer ID signing, which needs the Apple Developer Program ($99 a year). Required before sharing the app widely.
- Auto-update (`electron-updater` with GitHub Releases), which needs signing first.
- Windows and Linux builds.
- A per-launch secret token on the local API, so other local processes cannot call it. The web version has the same exposure today.

---

## 4. Files touched

| File | Change |
|---|---|
| `server/app.ts` | New: `startServer()` shared by web and desktop |
| `server/main.ts` | Becomes a thin wrapper, same behaviour |
| `server/ai/api.ts` or `server/memory/memory.ts` | Content directory from `NOTES_CONTENT_DIR` |
| `desktop/main.ts`, `desktop/preload.ts` | New: Electron main process and preload |
| `desktop/build.mjs` | New: esbuild bundle of main |
| `desktop/icon.icns` | New: app icon |
| `desktop/importTracker.ts`, `desktop/menu.ts` | New: File › Import tracker.json… |
| `scripts/export-tracker.ts` | New: `npm run tracker:export`, tracker data (Postgres or file) to JSON |
| `src/main.tsx`, `src/app/desktop.css`, `src/app/Shell.tsx`, `src/desktop.d.ts` | Desktop-only title bar styles, scoped to `.is-desktop` |
| `src/features/voice/useSpeech.ts` | Hide voice when running in the desktop app |
| `package.json` | `desktop:dev`, `desktop:build` scripts, electron-builder config, dev dependencies |
| `.gitignore` | `desktop/out/`, `release/` |
| `README.md` | A "Desktop app (macOS)" section |

## Hardening and memory review (2026-12-20)

The main process is a composition root (`desktop/main.ts`) over single-purpose modules, each under 120 lines like the rest of the code:

| File | What it owns |
| --- | --- |
| `security.ts` | Electron's security checklist: permissions denied except clipboard writing, no `<webview>`, no new windows, no navigation away from the app (links open in the browser) |
| `window.ts` | The window: `contextIsolation`, `sandbox`, no Node in the page, background throttling, reload once if the page process crashes |
| `port.ts` | The stable port |
| `windowState.ts`, `menu.ts`, `paths.ts`, `shellPath.ts`, `importTracker.ts` | As before |

- **Closing the window quits.** Before, the app stayed alive with no window, the Mac default for document apps. It kept the server, the database pool and Chromium in memory, and the Dock reopened a window whenever the app was switched to. A single-window app quits on close, as System Settings does.
- **Clean shutdown:** on quit the server stops taking requests and the Postgres pool is closed before the process exits.
- **APIs refuse other websites.** `isTrusted` in `server/http.ts` checks the Host (DNS rebinding) and also the Origin and `Sec-Fetch-Site` headers. Before, any page open in a browser could send a POST to the local server and start AI calls on your key. Tested in `scripts/tracker/api.test.ts`.
- **Content-Security-Policy** on the page (`server/static.ts`): scripts from the app's own origin only. The inline theme script moved to `public/theme-init.js` so that rule holds.
- **Electron fuses** in the packaged app (`electron-builder.yml`): no run-as-Node, no `NODE_OPTIONS`, no inspector, ASAR integrity checked.
- **No AI vendor SDK:** every provider (Anthropic, OpenAI-compatible, Ollama) is an adapter behind one `Provider` interface (`server/ai/provider.ts`) that speaks plain HTTPS with `fetch`. The Anthropic SDK (1.7 MB of the 1.8 MB bundle) is gone: one less third-party package in the supply chain, and nothing vendor-specific loads unless you pick that provider. `main.mjs` went from 1.7 MB to 61 KB.
- **Privacy defaults:** cleaning emails, phone numbers and pay figures out of your text before it goes to a cloud model is on unless you turn it off; images load only from the app (a pasted job description can't call a tracker); raw HTML in Markdown is shown as text.
- **No black flash between pages** (web and desktop): the Suspense boundary stays mounted and navigation is a React transition, so the current page stays until the next is ready; the other pages' code is fetched when the browser is idle (`preloadPages`); Track's tabs no longer remount the layout.

Measured after a tour of every page: main process 162 MB, page 224 MB, GPU 82 MB, utility 45 MB, about 510 MB in all. Chromium accounts for most of it, and any Electron app (VS Code, Slack, Figma) has the same four processes. The page's own JavaScript heap was 17 MB.

Untouched: `Dockerfile`, `docker-compose.yml`, `server/pgRepo.ts`, `server/vitePlugin.ts`, and all of `src/` except the voice hook and the title bar hooks above.

---

## 5. Order and size

| Phase | Size | Needs |
|---|---|---|
| D0 Reusable server | Small | Nothing |
| D1 Dev shell | Small | D0 |
| D2 Self-contained app | Medium | D1 |
| D3 Mac packaging | Medium | D2 |
| D4 Polish | Medium | D3 |

App size: about 270 MB installed and 117 MB as a DMG, mostly Electron's bundled Chromium.
