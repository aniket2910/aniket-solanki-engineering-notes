# 🚀 Aniket's Engineering Notes

### Hey there, fellow engineer. 

If you are reading this, chances are you are in the thick of the interview grind. I know exactly what you are going through. 

You’ve probably spent countless late nights grinding through endless LeetCode problems, sketching out System Design boxes, debugging JS closures, memorizing TS types, reviewing React reconciliation, and reading up on Node, Postgres, Databases, Kafka queues, and OS cores. It is an overwhelming mountain of information to carry in your head, and interview prep can feel incredibly isolating and exhausting. You are trying to balance work, life, and the high-pressure demand to perform flawlessly on a whiteboard. 

**If you’ve ever felt burned out, lost interest, or wondered if you're studying the right way—you have come to the right place.**

This repository is built to be a sanctuary from the noise. It’s where I lay out real engineering problems and break them down to their absolute core. But I don't know everything, and I make mistakes too. If you spot a bug or a typo, or if you have a cleaner way to solve something, please correct me! Follow the PR template, share your solutions, and let's make this a space where we learn and grow together.

To build this revision guide, I pair-programmed with the **Antigravity AI** tool. My goal was simple: strip away the dry, boring, and over-engineered academic jargon. Instead, I wanted to keep it simple, visual, and minimal—focusing on intuitive real-world analogies and clean TypeScript code. It's designed to help you quickly review, keep your momentum high, and actually enjoy the preparation process without losing interest.

I will be gradually covering all the major engineering topics here, so please stay tuned. 

In this incredible AI era, a huge thank you to the tools that make our daily engineering workflows easier and keep our creative sparks alive—like **Antigravity, ChatGPT, Claude, and GitHub Copilot**.

Take a deep breath. You’ve got this. Let's make this preparation journey a little more human.

---

---

## What this is

**Engineering Notes is a reading room for interview prep and a private job tracker, in one app you run on your own machine.**

![The Read page: DSA, System Design and question banks for JavaScript, React, Node.js and design patterns](docs/screenshots/read.png)

- **Read:** interview notes, one topic at a time: the concept, how to answer it, and the follow-ups that come up. 164 DSA problems with a code runner, 67 System Design fundamentals with reference designs and a practice canvas, and 317 questions for JavaScript, React, Node.js and design patterns.
- **Track:** a private tracker for your job search and career: what you are aiming for this year, every application, every interview round, offers, and a journal of your wins for the next resume.

Clone it and run it: the notes are there, and the tracker starts **empty**. Everything you add stays on your machine.

## Why a web version and a desktop version

**The web version** is for everyone. Clone, `npm run dev`, open the browser. It runs anywhere Node runs.

**The desktop version** solves my own problem. I read on a MacBook, and in the browser my notes were always one tab among thirty, so every switch to check something broke the flow of reading. The desktop app gives the notes a window of their own: no address bar, no other tabs, in the Dock, one ⌘Tab away.

And while I read, I apply. When I come across a job, the tracker is in the same window, so logging the application takes a few seconds and I am back to reading. Preparing for interviews and running the job search turned out to be one activity, so they live in one app.

Both are the same code. The desktop app starts the same server inside an Electron window, and both run from this repo with one command each. There is nothing to download.

| | Web | Desktop (macOS) |
|---|---|---|
| Start | `npm run dev` | `npm run desktop` |
| Opens in | Your browser, http://localhost:5180 | Its own Mac window |
| Tracker saved to | `data/tracker.json` in the repo (git-ignored) | `~/Library/Application Support/Engineering Notes/` |
| Setup guide | [WEB_SETUP.md](WEB_SETUP.md) | [DESKTOP_SETUP.md](DESKTOP_SETUP.md) |

![The desktop app: a DSA problem in its own Mac window](docs/screenshots/desktop-read.png)

## Quick start

You need **Node.js 22+**, npm and Git.

```bash
git clone https://github.com/aniket2910/aniket-solanki-engineering-notes.git
```

```bash
cd aniket-solanki-engineering-notes && npm install
```

Then either the web app:

```bash
npm run dev
```

or the desktop app:

```bash
npm run desktop
```

Full steps, data locations, optional Postgres and AI, and troubleshooting: [WEB_SETUP.md](WEB_SETUP.md) and [DESKTOP_SETUP.md](DESKTOP_SETUP.md).

---

## A tour

The screenshots below are generated from the real app by `npm run screenshots`. The tracker screens use the built-in demo data, where every company is made up. Yours starts empty.

### Read: DSA

Complexity first, then 164 problems grouped by pattern, each with the idea in one line, hints, an approach, a TypeScript solution and an editor that runs your answer against tests in the browser. A cheat sheet and spaced repetition bring problems back when they are due.

![The DSA sheet, grouped by pattern](docs/screenshots/dsa-home.png)

![A DSA problem: the explanation on the left, your code and the test runner on the right](docs/screenshots/dsa-problem.png)

| | |
|---|---|
| ![A DSA concept page](docs/screenshots/dsa-concept.png) | ![The DSA cheat sheet](docs/screenshots/dsa-cheatsheet.png) |
| Concept pages explain the idea before the problems use it. | The cheat sheet: every pattern and its tell on one page. |

### Read: System Design

67 fundamentals, from the interview framework and back-of-envelope estimation to consistent hashing and choosing a database. Reference systems (ride booking, chat, calendar and more) come as notes, an interactive diagram where every box says why it is there, and a practice mode. A playbook, a drill and a blank canvas for your own designs round it out.

![System Design home](docs/screenshots/system-design-home.png)

![The ride-booking reference design: click any component to see why it is there, or trace a request](docs/screenshots/system-design-system.png)

| | |
|---|---|
| ![System Design fundamentals](docs/screenshots/system-design-topic.png) | ![The practice canvas](docs/screenshots/system-design-canvas.png) |
| The fundamentals, in the order an interview uses them. | A canvas to sketch and practise your own designs. |

### Read: question banks

JavaScript, React, Node.js and design patterns, 317 questions in all. Every question is tagged basic, intermediate or advanced and answered the way you would say it in the room: one line first, then a picture to think with, why it matters, and code. Hide the answers to test yourself.

| | |
|---|---|
| ![The JavaScript question bank](docs/screenshots/questions-subject.png) | ![React hooks questions](docs/screenshots/questions-section.png) |
| Each subject is split into sections with their question counts. | Filter by level, hide answers, jump from the outline. |

### Search everything

⌘K searches every problem, concept, System Design topic and question across the app.

![⌘K search for "closure"](docs/screenshots/search.png)

### Track: your job search

On a fresh clone the tracker is empty and asks for one thing: the role you are aiming for this year.

![The empty tracker on a fresh clone](docs/screenshots/track-empty.png)

Once it fills up, the Applications board shows what is coming up this month and every application by stage. **Tell the tracker what happened** takes plain sentences ("I applied to Acme for SDE-2 today through a referral") when an AI provider is set.

![The applications board with the calendar strip and the assistant](docs/screenshots/track-board.png)

Each application keeps its rounds, interview prep, fit against your target, and the offer with its figures read against your floor and ideal.

![An application with its rounds and offer](docs/screenshots/track-application.png)

| | |
|---|---|
| ![Targets](docs/screenshots/track-targets.png) | ![Insights](docs/screenshots/track-insights.png) |
| **Targets:** the role, pay floor and ideal, locations and must-haves for the year. Every application is checked against them. | **Insights:** how far applications got, how they ended, offers side by side, and a weekly read. |
| ![The career journal](docs/screenshots/track-journal.png) | ![The resume builder](docs/screenshots/track-resume.png) |
| **Journal:** your roles and the year's wins as situation, action, result and the number. | **Resume:** pick a lane, tick the bullets, tailor it to a job, save as PDF. |

![Settings: storage, backups, AI provider](docs/screenshots/settings.png)

### The desktop app

The same app in its own window. The header doubles as the title bar, links to other sites open in your browser, and it follows your system's light or dark mode.

![The tracker in the desktop app](docs/screenshots/desktop-track.png)

| | |
|---|---|
| ![System Design in the desktop app](docs/screenshots/desktop-system-design.png) | ![The desktop app in light mode](docs/screenshots/desktop-light.png) |
| Reference designs fill the window. | Light mode follows macOS. |
| ![The empty tracker in the desktop app](docs/screenshots/desktop-track-empty.png) | |
| A fresh start in the desktop app: empty, data in Application Support. | |

Every feature in detail, including offers, the career journal, AI, voice and Postgres: [docs/FEATURES.md](docs/FEATURES.md).

---

## What is coming

This is a work in progress, shipped in small steps. The big pieces still to come:

- **Bring your own AI subscription.** Plug in Claude, ChatGPT or Gemini from Settings and use the subscription you already have. Today the AI works through an Anthropic key, the Claude Code CLI, an OpenAI-compatible endpoint or Ollama, and is optional.
- **Talk first.** An **Add** button on every page: say what you learned and get a note drafted in the house format. Ask questions about the page you are reading. Finish every tracker flow by talking.
- **Your content, your copy.** Hide whatever notes do not fit you, locally, without touching the repo, and add your own next to the defaults.
- **A template for any stack.** The notes here are for JavaScript, React and Node.js because that is my stack. Content packs will let a Java or Go engineer swap in their own and keep the app.
- **Desktop everywhere.** Windows and Linux, and optional signed builds.

The ordered list, with what is done and what is next: [ROADMAP.md](ROADMAP.md).

## Your data stays yours

- The tracker is saved to `data/tracker.json` (web) or Application Support (desktop). `data/` is git-ignored, so your applications never reach the repo.
- AI settings and keys go to a git-ignored `.env`.
- **Settings → Export backup** gives you everything as one JSON file; **Import backup** reads it back; **Start over** empties it.

## For contributors

How it was built, phase by phase: [APP_PLAN.md](APP_PLAN.md) for the app and [DESKTOP_PLAN.md](DESKTOP_PLAN.md) for the desktop shell. V1 (the Revise app and the old pipeline tracker) is kept at the [`v1` tag](../../tree/v1).

### Project structure

```
content/            the notes, as data (exempt from the line rule)
  types.ts          shapes of a problem page and a concept page
  dsa/              the DSA sheet: concepts/, notes/ (one file per problem), sheet.ts
  system-design/    fundamentals/ (Markdown), systems/ (write-ups + diagrams), playbook/
src/
  app/              router, shell, top bar, page transitions
  design-system/    tokens + Tailwind theme, icons, cards, badges, motion presets
  features/         one folder per feature (content, dsa, tracker, ...)
  features/dsa/     sheet, concept and problem pages, the editor, the test runner (Web Worker), progress
  features/system-design/  docs reader, interactive widgets, reference and practice canvas, playbook, drill
  features/search/  the ⌘K palette across every topic
  features/tracker/ the tracker: model/ (types, fit, status, edits: pure functions), store/, ui/
  features/ai/      AI settings and the hooks every AI button uses
  features/voice/   browser speech recognition and the hold-to-talk mic
  pages/            thin route components
  shared/           framework-free helpers and generic hooks
server/             the tracker API (a Vite plugin in dev, app.ts + main.ts in production), file and Postgres storage, ai/ providers and tasks
desktop/            the Electron app: main process, menu, preload, paths and PATH helpers, icon, esbuild and electron-builder config
scripts/            check-source.mjs (120-line and no-inline-style rules), check-content.ts, check-tracker.ts, seed-demo.ts
  screenshots/      npm run screenshots: the README images, captured from the real app in headless Chrome
docs/               FEATURES.md (every feature in detail) and screenshots/
```

House rules: no file in `src/` over 120 lines, no inline styles, every colour and radius comes from the design tokens, hooks own behaviour and components render.

### Other notebooks in this repo

These are plain Markdown and are not part of the app (yet):

- [AI_ENGINEER](AI_ENGINEER) · [STORYTELLING](STORYTELLING) · [RESEARCH_PAPERS](RESEARCH_PAPERS) · [MY_DESIGNS](MY_DESIGNS)
