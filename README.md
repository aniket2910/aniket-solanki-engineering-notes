# 🚀 Aniket's Engineering Notes

### Hey there, fellow engineer. 

If you are reading this, chances are you are in the thick of the interview grind. I know exactly what you are going through. 

You’ve probably spent countless late nights grinding through endless LeetCode problems, sketching out System Design boxes, debugging JS closures, memorizing TS types, reviewing React reconciliation, and reading up on Node, Postgres, Databases, Kafka queues, and OS cores. It is an overwhelming mountain of information to carry in your head, and interview prep can feel incredibly isolating and exhausting. You are trying to balance work, life, and the high-pressure demand to perform flawlessly on a whiteboard. 

**If you’ve ever felt burned out, lost interest, or wondered if you're studying the right way—you have come to the right place.**

This repository is built to be a sanctuary from the noise. It’s where I lay out real engineering problems and break them down to their absolute core. But I don't know everything, and I make mistakes too. If you spot a bug or a typo, or if you have a cleaner way to solve something, please correct me! Follow the PR template, share your solutions, and let's make this a space where we learn and grow together.

I build this app by pair-programming with **Claude Code**: I decide what it should be and how it is designed, and I review every change. My goal was simple: strip away the dry, boring, and over-engineered academic jargon. Instead, I wanted to keep it simple, visual, and minimal—focusing on intuitive real-world analogies and clean TypeScript code. It's designed to help you quickly review, keep your momentum high, and actually enjoy the preparation process without losing interest.

I will be gradually covering all the major engineering topics here, so please stay tuned. 

In this incredible AI era, a huge thank you to the tools that make our daily engineering workflows easier and keep our creative sparks alive—like **Claude, Claude Code, ChatGPT and GitHub Copilot**.

Take a deep breath. You’ve got this. Let's make this preparation journey a little more human.

---

---

## What this is

**Engineering Notes is a reading room for interview prep, a daily revision plan, and a private record of your career, in one app you run on your own machine.**

![The main page: a journey line that goes up and down each day, with a year of activity](docs/screenshots/home.png)

![The Read page: DSA, System Design and question banks for JavaScript, React, Node.js, DBMS and more](docs/screenshots/read.png)

- **Your journey:** the app opens on one line that rises and falls with your work each day, built from your roles, your wins, your study days, and GitHub, LeetCode, GitLab or Codeforces.
- **Plan:** what to revise today, built around your hours, your level in each topic and your next interview, with timed DSA tests.
- **Read:** interview notes, one topic at a time: the concept, how to answer it, and the follow-ups that come up. 165 DSA problems with a code runner, 67 System Design fundamentals with reference designs, a practice canvas and a playground where you break a system and fix it, and 521 questions for JavaScript, React, Node.js, DBMS and SQL, design patterns, low-level design, cloud and DevOps, and messaging. The **AI Engineer course** is being written there too, chapter by chapter.
- **Track:** a private tracker for your job search and career: what you are aiming for this year, every application, every interview round, offers, and a journal of your wins for the next resume. **Job Scout** finds open jobs that fit you, through your own Claude.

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
| Data saved to | Postgres (`npm run db`), shared with desktop | The same Postgres, shared with web |
| Setup guide | [WEB_SETUP.md](WEB_SETUP.md) | [DESKTOP_SETUP.md](DESKTOP_SETUP.md) |

![The desktop app: a DSA problem in its own Mac window](docs/screenshots/desktop-read.png)

## Quick start

You need **Node.js 22+**, npm, Git and Docker.

```bash
git clone https://github.com/aniket2910/aniket-solanki-engineering-notes.git
```

```bash
cd aniket-solanki-engineering-notes && npm install
```

Start the Postgres database both apps share (Docker, on this machine only):

```bash
npm run db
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

The screenshots below are generated from the real app by `npm run screenshots`. The people, companies and accounts in them are made up. Yours starts empty.

**New in version 2:** [your journey](#your-journey), [medals](#medals), [a daily plan](#plan-what-to-revise-today), [timed DSA tests](#plan-timed-dsa-tests), [low-level design](#read-low-level-design), [undo and redo](#undo-and-redo), and new date, time and number inputs.

### Your journey

The app opens on it. The number has two parts: **earned**, from education, roles, wins and active days, which never goes down, and **form**, from 0 to 100, which shows how active your last weeks were. So the line climbs over the years and still moves every day. Drag it, zoom from ten years to two weeks, and press a day to see what you did.

![What you work on: LeetCode topics and the projects your commits went to](docs/screenshots/home-practice.png)

| | |
|---|---|
| ![Connecting coding accounts](docs/screenshots/home-accounts.png) | ![The first visit](docs/screenshots/home-empty.png) |
| **Coding accounts:** add a GitHub, LeetCode, GitLab or Codeforces username. Only the public profile is read, so there is no password. | **First visit:** before there is a line, the page says where to start. |

### Medals

Ownership, leadership, mentorship, communication and accountability, each with four levels. You earn them with entries from your own journal, and each medal shows its proof and what the next level needs.

![Five medals with their level, proof and next step](docs/screenshots/journey-medals.png)

### Plan: what to revise today

Say when you wake up, how long you can study and what to cover. Rate yourself in each topic once, and every day gets a list: what is due again, what is weak, what is new, and what your next interview is likely to ask. What you leave goes back into the coming days.

![Today's plan in interview mode, with a session for each kind of study](docs/screenshots/plan-today.png)

| | |
|---|---|
| ![Setting up the plan](docs/screenshots/plan-setup.png) | ![The level check](docs/screenshots/plan-levels.png) |
| **Setup:** your hours, meals, length and subjects. The timetable changes as you do. | **Level check:** Blank, Rusty, Got this or Can teach it, for each topic. |

![A study session: one question at a time, with a timer](docs/screenshots/plan-session.png)

### Plan: timed DSA tests

A contest on Wednesdays and Fridays, a weekly test on Mondays, and a unit test at the end of the month and of your plan. Most problems come from topics you have revised, and one from the next topic. Afterwards you say where you got stuck, then see the hints and the solution.

![Tests taken, cleared and missed](docs/screenshots/plan-tests.png)

### Moving around

Every page inside Read and Plan has a path bar. Click a name to go up a level, or its arrow to jump to any page beside it: from a caching note straight to the interview playbook, or from DBMS to React. Long lists have a search box, and new notes appear in it by themselves.

![The path bar on the caching note, with the list of System Design sections open](docs/screenshots/path-bar.png)

### Read: DSA

Complexity first, then 165 problems grouped by pattern, each with the idea in one line, hints, an approach, a TypeScript solution and an editor that runs your answer against tests in the browser. A cheat sheet and spaced repetition bring problems back when they are due.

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

### Read: system design playground

Send traffic to a small system, watch it break, then fix it. The first problem is the thundering herd: a cached item expires and thousands of requests reach the database together. Pick the cause, play 30 seconds, and move over the charts to see any moment.

![Many items expire together: more than 2,000 queries line up at the database and page errors start](docs/screenshots/playground-herd.png)

Then switch on any of six fixes and compare the result with the same traffic without them. Each fix says how it works, why, why not and what it costs. It is a simple model for learning, not for planning real capacity.

![The result with random expiry times: the goals are met, beside the numbers without fixes](docs/screenshots/playground-fix.png)

### Read: question banks

JavaScript, React, Node.js, DBMS and SQL, design patterns, cloud and DevOps (AWS, Docker, Kubernetes) and messaging (Kafka, RabbitMQ, SQS), 521 questions in all with low-level design, plus **Interview communication**: how to answer out loud, from the introduction and career gaps to defending resume bullets, behavioral stories, the HR call, salary negotiation and the questions to ask. Every question is tagged basic, intermediate or advanced and answered the way you would say it in the room: one line first, then a picture to think with, why it matters, and code. Hide the answers to test yourself.

| | |
|---|---|
| ![The JavaScript question bank](docs/screenshots/questions-subject.png) | ![React hooks questions](docs/screenshots/questions-section.png) |
| Each subject is split into sections with their question counts. | Filter by level, hide answers, jump from the outline. |

### Read: DBMS and SQL

Twelve topics, from what a database is to normalization, transactions, locking, indexing, window functions and safe schema changes. One food delivery example runs through them, and every topic has an interactive diagram: crash a money transfer, run two transactions at different isolation levels, check a schedule, find a key, or search with and without an index.

![Two transactions at the same time: pick a problem and an isolation level](docs/screenshots/dbms-isolation.png)

| | |
|---|---|
| ![Normalizing one table step by step](docs/screenshots/dbms-normalization.png) | ![The join explorer](docs/screenshots/dbms-join.png) |
| From one wide table to 3NF, with the problem marked in each step. | Change the join type and see which rows stay. |

![The twelve DBMS and SQL topics](docs/screenshots/dbms-subject.png)

### Read: the AI Engineer course

How AI works and how to build products with it, in simple English, written as I learn it. Three chapters are ready: the evolution of AI, whether ChatGPT knows or guesses, and the secret language of LLMs (Large Language Models). Each one starts with the problem people had, explains the idea, and ends with questions and a small exercise. More chapters are coming.

![The AI Engineer course, with its chapters in reading order](docs/screenshots/ai-course.png)

The third chapter has a live tokenizer. Type any text and see the pieces a model reads. It runs on your computer, so the text is not sent anywhere.

![A sentence split into tokens, with the counts](docs/screenshots/ai-tokenizer.png)

### Read: low-level design

How to run the round, the building blocks, the classic problems (parking lot, elevator, splitting expenses) and product features (login, booking, notifications). Each design has its scope, working code, the trade-offs and the change the interviewer asks for next.

![Low-level design: classic problems](docs/screenshots/low-level-design.png)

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
| ![The career journal](docs/screenshots/track-journal.png) | ![The resume editor](docs/screenshots/track-resume.png) |
| **Me → Experience:** your roles and each year's wins as situation, action, result and the number. | **Me → Resume:** write, arrange and lay out each resume beside the exact page, then download the PDF. |

![Settings: storage, backups, AI provider](docs/screenshots/settings.png)

### Undo and redo

⌘Z and ⇧⌘Z (Ctrl on other systems) work across Track, Me and Settings, for the last 100 changes. After a delete or a move, a message offers **Undo**.

![A deleted entry, with a message that offers to undo it](docs/screenshots/undo.png)

### Me: your private profile

Everything about you in one place, kept in your local database and never in the repo:

- **Profile:** the resume header (name, contact, links with a display name and a URL), summaries and education.
- **Journey:** the same line as the main page, with your medals and everything that earned points.
- **Experience:** each year's work and wins, the roles they came from, and STAR stories.
- **Skills:** the one place your skills live, as groups you drag into the order resumes print them. Saves as you type.
- **Answers:** your own words for the introduction, why you left, every resume bullet with its follow-ups, behavioral, HR, salary and the questions to ask. Hide the answers and say them out loud.
- **Resume:** one editor for the whole page: add, rename, reorder or hide sections, write jobs, projects, achievements and links, and set the font, spacing and margins beside the exact page. **Fill one page** removes a second page or an empty strip. Keep one resume per company, and download the PDF.
- **Card:** a professional card in 3D that tilts and turns over, in Graphite, Aurora or Ivory, with your headline and stack. Download it as an image to attach anywhere.

Have your answers and experience as files already? Put them in `private/` (git-ignored) and run `npm run me:import -- private`. See [Your data stays yours](#your-data-stays-yours).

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

- Everything (tracker, your plan, DSA progress, coding activity, system-design boards, AI memory) is saved in a local Postgres in Docker, on this machine only, and shared by the web and desktop apps. None of it is in the repo.
- **Coding accounts** are read from public profiles by the server on your machine. The username goes to that site and nowhere else, and nothing is ever posted.
- AI settings and keys go to a git-ignored `.env`.
- `private/` is git-ignored too: keep files about you there (answers as Markdown, profile and experience as `me.json`) and load them with `npm run me:import -- private`. It backs up the database first and can be re-run safely.
- **Daily backups:** `npm run db` also starts a small backup job. It saves the whole database to `~/engineering-notes-backups/<date>/notes.dump`, outside the repo, and refreshes today's file every hour while Docker is running. Set `BACKUP_DIR` and `TZ` in `.env` to change the folder and the time zone. To go back to a day, close the app and run `npm run db:restore -- 2026-01-31`; the current data is saved first.
- **Settings → Export backup** gives you everything as one JSON file; **Import backup** reads it back; **Start over** empties it.

## For contributors

What changed in each version, from the first one: [CHANGELOG.md](CHANGELOG.md). How a change becomes a version: [docs/RELEASING.md](docs/RELEASING.md).

How it was built, phase by phase: [APP_PLAN.md](APP_PLAN.md) for the app and [DESKTOP_PLAN.md](DESKTOP_PLAN.md) for the desktop shell.

### Project structure

```
content/            the notes, as data (exempt from the line rule)
  types.ts          shapes of a problem page and a concept page
  dsa/              the DSA sheet: concepts/, notes/ (one file per problem), sheet.ts
  system-design/    fundamentals/ (Markdown), systems/ (write-ups + diagrams), playbook/
  ai-engineer/      the AI Engineer course, one Markdown file per chapter
src/
  app/              router, shell, top bar, page transitions
  design-system/    tokens + Tailwind theme, icons, cards, badges, motion presets
  features/         one folder per feature (content, dsa, tracker, ...)
  features/dsa/     sheet, concept and problem pages, the editor, the test runner (Web Worker), progress
  features/path-bar/ where a page sits in the app, and the lists to move between pages
  features/system-design/  docs reader, interactive widgets, reference and practice canvas, playbook, drill
  features/playground/ the system design simulators: the model (pure functions) and its page
  features/search/  the ⌘K palette across every topic
  features/plan/    the daily plan and timed tests: model/ (pure functions), ui/
  features/journey/ the journey line, medals and streak
  features/activity/ coding accounts: what each site shares, merged by day
  features/tracker/ the tracker: model/ (types, fit, status, edits: pure functions), store/, ui/
  features/me/      your profile, experience, skills, answers and card
  features/resume/  the resume editor: model/, draw/ (one layout for the preview and the PDF), ui/
  features/ai/      AI settings and the hooks every AI button uses
  features/voice/   browser speech recognition and the hold-to-talk mic
  pages/            thin route components
  shared/           framework-free helpers and generic hooks
server/             the tracker API (a Vite plugin in dev, app.ts + main.ts in production), file and Postgres storage, ai/ providers and tasks, activity/ readers for each coding site
desktop/            the Electron app: main process, menu, preload, paths and PATH helpers, icon, esbuild and electron-builder config
scripts/            check-source.mjs (120-line and no-inline-style rules), check-content.ts, check-lld.ts (runs the low-level design code), check-dbms.ts (the rules behind the DBMS diagrams), check-course.ts (the AI Engineer chapters and the tokenizer), check-tracker.ts, seed-demo.ts
  screenshots/      npm run screenshots: the README images, captured from the real app in headless Chrome, with made-up data
docs/               FEATURES.md (every feature in detail), RELEASING.md (the release checklist) and screenshots/
```

House rules: no file in `src/` over 120 lines, no inline styles, every colour and radius comes from the design tokens, hooks own behaviour and components render.
