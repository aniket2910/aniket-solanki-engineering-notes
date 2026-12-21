# Desktop app setup (macOS)

Run Engineering Notes as its own Mac window, straight from the source code. There is nothing to download or install beyond the repo: you clone it and start it with one command, the same way you start the web app.

The web version is set up in [WEB_SETUP.md](WEB_SETUP.md). Both run the same code and the same notes; the desktop app only adds the window around them.

## Why a desktop version

I read my notes on a MacBook, and in the browser they were always one tab among thirty. Jumping between tabs breaks the reading flow. The desktop app gives the notes a window of their own: no address bar, no other tabs, in the Dock, opened with ⌘Tab.

And while I read, I apply. When a job post turns up, the tracker is in the same window, under **Track**, so logging the application takes a few seconds and I go back to reading.

## What you need

- **macOS.** It is built and tested on Apple Silicon. Electron also runs on Intel Macs, Windows and Linux, but those are untested; see [ROADMAP.md](ROADMAP.md).
- **Node.js 22 or newer** and **npm**.
- **Git**.
- **Docker**, for the Postgres database the desktop app and the web app share. Start it once with `npm run db` (see [WEB_SETUP.md](WEB_SETUP.md#2-start-postgres)).

No API key.

## 1. Clone and install

```bash
git clone https://github.com/aniket2910/aniket-solanki-engineering-notes.git
```

```bash
cd aniket-solanki-engineering-notes
```

```bash
npm install
```

`npm install` downloads Electron (about 100 MB) into `node_modules`.

## 2. Start it

```bash
npm run desktop
```

This builds the UI, compiles the Electron main process and opens the app window. The window starts its own local server on `127.0.0.1:51880` (the same port every launch, so the page keeps its theme and view settings; another free port, remembered in `server.json`, if something else holds it), so nothing outside your Mac can reach it. Closing the window quits the app: the server stops, the database connections close and the memory is given back. Opening it again (Dock, Spotlight or `npm run desktop`) while it runs focuses the window that is already open.

The tracker starts **empty**. **Look around with demo data** on the Track page fills it with a made-up job search, and **Settings → Start over** empties it again.

## Developing: hot reload

```bash
npm run desktop:dev
```

This runs the Vite dev server and opens the Electron window on it, so edits to the React code show up immediately, as in `npm run dev`. Quitting the app stops Vite too. Extra arguments go to Electron, for example `npm run desktop:dev -- --remote-debugging-port=9222`.

## Where your data goes

In the same Postgres database as the web app: the tracker, DSA progress, system-design boards and the AI memory. The two apps always show the same data. Whatever you change in one shows up in the other when you switch to its window. See [WEB_SETUP.md](WEB_SETUP.md#where-your-data-goes) for the tables and how a save made in both apps at once is handled.

By default it connects to `postgres://notes:notes@localhost:5434/notes`, the database `npm run db` starts. For another one, add `DATABASE_URL=...` to the `.env` in `~/Library/Application Support/Engineering Notes/` (**File › Open Data Folder** opens it). Your AI settings (Settings → AI) are saved to that same file. If Postgres is not running, the window still opens and says so. Start it, then switch back to the window.

**File › Import tracker.json…** puts a tracker backup (or an old `tracker.json` from before Postgres) into the database for both apps. The current one is saved as a backup file in the data folder first.

## What is different from the web app

- The window has no title bar: the app's own header holds the traffic lights and drags the window.
- Links to other sites open in your default browser, never inside the app.
- A second launch focuses the window that is already open.
- The window remembers its size and position.
- **Voice dictation does not work** in the desktop app yet (Electron's Chromium has no speech service). Type instead, or use the web app in Chrome for voice.

## Commands

| Command | What it does |
|---|---|
| `npm run desktop` | Build and open the app from source (same as `npm run desktop:start`) |
| `npm run desktop:dev` | Electron window on the Vite dev server, with hot reload |
| `npm run desktop:compile` | Only compile the Electron main process and preload into `desktop/out/` |

## Optional: build a .app for yourself

You do not need this to use the app. If you want a `.dmg` to drag into Applications:

```bash
npm run desktop:dist
```

It writes `release/Engineering Notes-<version>-arm64.dmg`, signed ad hoc, which is enough for your own Mac. It is not notarized, so on another Mac it has to be opened with right-click › Open the first time. `release/` is git-ignored.

## Troubleshooting

- **"Electron failed to install correctly":** run `npm install` again, or `node node_modules/electron/install.js`.
- **The window opens blank:** run `npm run build` once on its own and read the error it prints.
- **A command is "not found" when the AI uses the Claude Code provider:** the app reads your login shell's PATH when it starts; make sure `claude` is on the PATH of a new terminal window.
