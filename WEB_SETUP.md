# Web app setup

Run Engineering Notes in your browser, from a fresh clone. Want it as its own window on your Mac instead? See [DESKTOP_SETUP.md](DESKTOP_SETUP.md). Both run the same code and the same notes.

## What you need

- **Node.js 22 or newer** (`node -v` to check). The server runs TypeScript directly with Node's built-in type stripping, so older versions will not start it.
- **npm** (comes with Node).
- **Git**, to clone the repo.

Nothing else. No database, no Docker and no API key is needed for the default setup.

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

`npm install` also downloads Electron for the desktop app. It is a dev dependency and is never loaded by the web app.

## 2. Start it

```bash
npm run dev
```

Open **http://localhost:5180**. Vite serves the UI with hot reload, and a small local API saves your tracker to `data/tracker.json`.

That is it. The notes (DSA, System Design, JavaScript, React, Node.js, design patterns) are there, and the tracker under **Track** starts **empty**.

## 3. Look around with demo data (optional)

The tracker is empty on a fresh clone. To see what it looks like full, click **Look around with demo data** on the Track page, or:

```bash
npm run seed:demo
```

Every company and person in it is made up. **Settings → Start over** empties it again.

## Run the production build

```bash
npm run build
```

```bash
npm start
```

`npm run build` type-checks and builds the UI into `dist/`. `npm start` serves `dist/` and the tracker API from one Node process on http://localhost:5180. Set `PORT` or `HOST` to change where it listens.

## Where your data goes

| Setup | Your tracker lives in |
|---|---|
| `npm run dev` or `npm start` | `data/tracker.json` in the repo folder. `data/` is git-ignored, so it never reaches GitHub. |
| `TRACKER_DATA_DIR=/some/folder npm run dev` | `/some/folder/tracker.json`, for example a synced folder |
| `DATABASE_URL=… npm run dev` | Postgres (see below) |
| A static build on any host, with no API | That browser's local storage |

The Track page shows which one is in use. **Settings → Export backup** writes everything to one JSON file, and **Import backup** reads it back.

## Optional: Postgres

```bash
docker compose up
```

That runs the app on http://localhost:5180 with the tracker in Postgres. To keep `npm run dev` and only run the database:

```bash
docker compose up db
```

```bash
DATABASE_URL=postgres://notes:notes@localhost:5434/notes npm run dev
```

## Optional: AI and voice

Everything works by hand with no AI. To turn on the assistant, company research, interview prep, round reviews and the rest, open **Settings → AI** and pick a provider: an Anthropic API key, the Claude Code CLI on your Claude subscription, any OpenAI-compatible endpoint, or a local Ollama model. Settings are saved to `.env` in the repo folder, which is git-ignored. Details in [docs/FEATURES.md](docs/FEATURES.md#ai-optional).

Voice (hold the mic and talk) works in Chrome, Edge and Safari.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload on http://localhost:5180 |
| `npm run build` | Type-check and build into `dist/` |
| `npm start` | Serve the build and the API from one Node process |
| `npm run seed:demo` | Fill an empty tracker with the made-up demo data |
| `npm run tracker:export` | Print your tracker as JSON |
| `npm run check` | Everything CI runs: house rules, content checks, every DSA answer against its tests, tracker tests, the build |
| `npm run screenshots` | Regenerate the README screenshots (needs Google Chrome; set `CHROME_PATH` for another Chromium) |

## Troubleshooting

- **`npm start` or `npm run seed:demo` fails with an error about `.ts` files or `--experimental-strip-types`:** your Node is older than 22. Upgrade it.
- **Port 5180 is busy:** `npm run dev` moves to the next free port and prints it. For `npm start`, set `PORT=5181`.
- **The tracker says it is saving in this browser:** you are on a static build with no API. Run `npm run dev` or `npm start` to save to a file.
