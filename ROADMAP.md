# Roadmap

Engineering Notes is being built in the open, one piece at a time. This page says where it stands, what it is meant to become, and what comes next, in order. Setup is in [WEB_SETUP.md](WEB_SETUP.md) and [DESKTOP_SETUP.md](DESKTOP_SETUP.md); the full reference for today's features is in [docs/FEATURES.md](docs/FEATURES.md).

## Where this is going

**A reading room and a job tracker, in one place, that you shape to your own stack.**

1. **Read** what you need for the next interview, in one calm window, without tab-hopping.
2. **Track** every application, round and offer as it happens, without leaving that window.
3. **Talk to it.** Say what happened, or what you want to learn, and the app files it or writes it. Use the AI subscription you already pay for: Claude, ChatGPT or Gemini.
4. **Make it yours.** The notes in this repo are a default, written for a JavaScript, React and Node.js engineer, because that is my stack. A Java or Go engineer should be able to keep only what helps them, hide the rest, and drop in their own notes, without forking the code.

## Where it stands today

| Area | State |
|---|---|
| Read: DSA (165 problems, concepts, code runner, spaced repetition) | Done |
| Read: System Design (67 fundamentals, 8 reference systems, practice canvas, drill) | Done |
| Read: system design playground (first problem: thundering herd) | Started |
| Read: question banks for JavaScript, React, Node.js, DBMS and SQL, design patterns, low-level design, cloud and messaging (521 questions by level) | Done |
| Read: AI Engineer course (3 chapters so far) | Started |
| Your journey: the daily line, coding accounts, streak and medals | Done |
| Plan: daily revision, level check, interview mode, timed DSA tests | Done |
| ⌘K search across every note, and a path bar to move between pages | Done |
| Track: targets, applications, rounds, offers, insights, calendar | Done |
| Undo and redo on Track, Me and Settings | Done |
| Me: profile, experience, skills, answers, card, and the resume editor with PDF | Done |
| Storage: a local JSON file, or Postgres; export and import backups | Done |
| Web app from source (`npm run dev`) | Done |
| Desktop app from source on macOS (`npm run desktop`) | Done |
| AI, first version: assistant, research, prep, reviews, through an Anthropic key, the Claude Code CLI, an OpenAI-compatible endpoint or Ollama | Working, optional, being reworked (below) |
| Voice: hold to talk, in the browser | Working in the web app, not yet in desktop |

On a fresh clone the notes are all there and the tracker is empty. Nothing you add leaves your machine.

## Next, in order

### 1. Bring your own AI subscription

Today the AI needs an API key, the Claude Code CLI, or a local model. The goal is that anyone with a subscription can plug it in from Settings and use it everywhere in the app.

- [ ] One provider screen: Claude, ChatGPT and Gemini side by side, each with "use my subscription" where the vendor offers a CLI or sign-in for it, and an API key otherwise.
- [ ] Gemini provider (Gemini CLI or API key).
- [ ] ChatGPT provider through the user's own subscription (Codex CLI or API key), next to the existing OpenAI-compatible one.
- [ ] A clear "what this sends and where" line under every AI button.
- [ ] Works the same in the web app and the desktop app.

### 2. Talk-first everywhere

The tracker already takes "I applied to Acme for SDE-2 today" and shows the change before saving it. That conversation becomes the main way in, for the notes too.

- [ ] An **Add** button on every Read page: say or paste what you learned, and the AI drafts a note in the house format (concept, how to answer it, the follow-ups) for you to edit and keep.
- [ ] Ask about the page you are reading: "explain this differently", "give me a harder follow-up", "quiz me".
- [ ] Finish the guided flows on Track (debrief, prep, journal) so each one can be done end to end by talking.
- [ ] Voice in the desktop app, through a speech-to-text provider instead of the browser's.

### 3. Your content, your copy

The notes in `content/` are the default set. Everyone should be able to trim it to what they need, locally, without touching the repo.

- [ ] **Hide** any subject, section or note from your copy, from the page itself. Hidden items are kept in your local data, not in git, so `git pull` still brings in new default notes.
- [ ] **Your own notes** saved to your data folder, next to the defaults, searchable with ⌘K, never committed.
- [ ] A reset that brings back everything you hid.
- [ ] Today, adding a section to an existing subject is one Markdown file in `content/questions/<subject>/`; a new subject also needs one line in `src/features/questions/bank.ts` and `src/features/content/topics.ts`. That second step goes away: a new folder becomes a new subject.

### 4. A template for any stack

- [ ] **Content packs:** a folder of Markdown with a small manifest (title, icon, order), loaded at start-up. Ship the JavaScript set as one pack among others.
- [ ] A starter pack and a short guide for writing one (Java, Go, Python, data engineering…).
- [ ] An empty mode: start with no default notes at all and only your own.

### 5. Desktop, everywhere

- [ ] Test and fix `npm run desktop` on Windows and Linux.
- [ ] Optional signed and notarized builds, and updates, for people who would rather not run from source.
- [ ] A per-launch token on the local API, so other programs on the machine cannot call it.

### 6. More of the playground

The simulator is there with one problem. Next, in order:

- [ ] Capacity and scaling: memory for each pod, requests for each pod, and bigger machines against more machines.
- [ ] AWS and Kubernetes: EC2, ECS or EKS, and where each part belongs, with its trade-offs.
- [ ] More problems: retry storms, hot keys, queue backlogs, and running out of database connections.
- [ ] The next problem picked from the skills in your profile, which stays on your machine.
- [ ] New areas: mobile, desktop, web bundlers, and AI workflows.
- [ ] Draw your own system and send traffic through it.

## How to follow along or help

Each step lands as its own pull request, with a version, a changelog entry, and the README and this page updated in the same change ([how](docs/RELEASING.md)). Spotted a mistake in a note, or have a better answer? Open a pull request using the template in `.github/`. Want a topic or a feature? Open an issue and say what you would use it for.
