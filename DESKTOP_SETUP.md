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

No database, no Docker, no API key.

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

This builds the UI, compiles the Electron main process and opens the app window. The window starts its own local server on a free port, bound to `127.0.0.1`, so nothing outside your Mac can reach it. Close the window and quit (⌘Q) to stop it.

The tracker starts **empty**. **Look around with demo data** on the Track page fills it with a made-up job search, and **Settings → Start over** empties it again.

## Developing: hot reload

```bash
npm run desktop:dev
```

This runs the Vite dev server and opens the Electron window on it, so edits to the React code show up immediately, as in `npm run dev`. Quitting the app stops Vite too. Extra arguments go to Electron, for example `npm run desktop:dev -- --remote-debugging-port=9222`.

## Where your data goes

| Command | Your tracker lives in |
|---|---|
| `npm run desktop` | `~/Library/Application Support/Engineering Notes/` (**File › Open Data Folder** opens it) |
| `npm run desktop:dev` | `data/tracker.json` in the repo, the same file `npm run dev` uses |

The desktop app never uses Postgres, even if `DATABASE_URL` is set in your shell. Your AI settings (Settings → AI) go to a `.env` file in the same Application Support folder. If you used the web app first, **File › Import tracker.json…** brings your `data/tracker.json` over (the current desktop tracker is backed up first).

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
