# Web app setup

Run Engineering Notes in your browser, from a fresh clone. Want it as its own window on your Mac instead? See [DESKTOP_SETUP.md](DESKTOP_SETUP.md). Both run the same code and the same notes.

## What you need

- **Node.js 22 or newer** (`node -v` to check). The server runs TypeScript directly with Node's built-in type stripping, so older versions will not start it.
- **npm** (comes with Node).
- **Git**, to clone the repo.
- **Docker** (Docker Desktop on a Mac), for the Postgres database. Everything you save is kept there, and the desktop app uses the same database, so both always show the same data.

No API key is needed.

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

## 2. Start Postgres

```bash
npm run db
```

That is `docker compose up -d db`: Postgres 16 with pgvector on `localhost:5434`, listening on this machine only, with its data in the `notes-pg` Docker volume. It keeps running in the background and starts again with Docker.

## 3. Start the app

```bash
npm run dev
```

Open **http://localhost:5180**. Vite serves the UI with hot reload, and a small local API saves to Postgres.

That is it. The notes (DSA, System Design, JavaScript, React, Node.js, design patterns) are there, and the tracker under **Track** starts **empty**.

## 4. Look around with demo data (optional)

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

Everything is in one Postgres database, shared by the web app and the desktop app:

| Table | What it holds |
|---|---|
| `tracker_document` | The tracker: applications, rounds, targets, the journal, resumes |
| `app_state` | DSA revision progress (ratings, due days, the heatmap, editor drafts) and the system-design boards, drill and playbook ticks |
| `memory_vectors` | The AI memory index (pgvector) |

Each document has a revision number. A save based on an old revision is refused, so the two apps never overwrite each other. The tracker reloads with the newer copy. Progress and boards apply your change again on top of it. Each app also fetches the latest when its window gets focus, so switching from one to the other shows what you just did.

Which database: `DATABASE_URL` in your environment, then `DATABASE_URL=` in the repo's `.env`, then `postgres://notes:notes@localhost:5434/notes` (the one `npm run db` starts). To use a hosted Postgres instead, put its URL in `.env` here and in the desktop app's `.env`.

The Track page shows where it saves. **Settings → Export backup** writes the tracker to one JSON file, and **Import backup** reads it back. `npm run tracker:export` and `npm run tracker:import -- <file>` do the same from the terminal.

**Coming from the JSON-file version:** run `npm run tracker:import -- data/tracker.json` once. DSA progress and boards saved in the browser are merged into Postgres the first time you open the app, then removed from the browser.

`docker compose up` (without `-d db`) also runs the app itself in a container on http://localhost:5180.

## Optional: AI and voice

Everything works by hand with no AI. To turn on the assistant, company research, interview prep, round reviews and the rest, open **Settings → AI** and pick a provider: an Anthropic API key, the Claude Code CLI on your Claude subscription, any OpenAI-compatible endpoint, or a local Ollama model. Settings are saved to `.env` in the repo folder, which is git-ignored. Details in [docs/FEATURES.md](docs/FEATURES.md#ai-optional).

Voice (hold the mic and talk) works in Chrome, Edge and Safari.

## Useful commands

| Command | What it does |
|---|---|
| `npm run db` | Start Postgres in Docker (`docker compose up -d db`) |
| `npm run dev` | Dev server with hot reload on http://localhost:5180 |
| `npm run build` | Type-check and build into `dist/` |
| `npm start` | Serve the build and the API from one Node process |
| `npm run seed:demo` | Fill an empty tracker with the made-up demo data |
| `npm run tracker:export` | Write the tracker from Postgres to a JSON backup file |
| `npm run tracker:import -- <file>` | Put a tracker JSON file into Postgres (the current one is backed up to `data/` first) |
| `npm run check` | Everything CI runs: house rules, content checks, every DSA answer against its tests, tracker tests, the build |
| `npm run screenshots` | Regenerate the README screenshots (needs Google Chrome; set `CHROME_PATH` for another Chromium) |

## Troubleshooting

- **`npm start` or `npm run seed:demo` fails with an error about `.ts` files or `--experimental-strip-types`:** your Node is older than 22. Upgrade it.
- **Port 5180 is busy:** `npm run dev` moves to the next free port and prints it. For `npm start`, set `PORT=5181`.
- **"Cannot reach Postgres localhost:5434/notes":** the database is not running. Start Docker, run `npm run db`, then switch back to the window (it retries on focus) or reload.
- **"No app server here":** you opened a static build with no API. Run `npm run dev` or `npm start`.
