# App plan: Engineering Notes + Career Tracker

One app anyone can clone and run. It has two halves that feed each other:

- **Read:** interview content (DSA and System Design first, more topics later).
- **Track:** your own job search and career journey, year by year, with AI help.

The content ships with the repo. The tracker ships **empty**: every person's data stays on their own machine.

---

## 0. Ground rules for the code

| Rule | How it is enforced |
|---|---|
| No source file over **120 lines** (components, hooks, server code) | `scripts/check-source.mjs` runs in `npm run check` and in CI, over `src/` and `server/` |
| No inline styles (`style={{…}}`) | The same `scripts/check-source.mjs` fails on any `style={…}` in `src/` |
| Styling through one CSS library and design tokens | Tailwind CSS v4, with the tokens from the System Design app as its theme |
| Animation through one library | Motion (`motion/react`): page transitions, list enter/exit, drawer and sheet slides |
| Minimal, quiet UI | Apple-like tone from the System Design app: one idea per screen, generous whitespace, floating islands only when needed |
| Single responsibility | Hooks own state, components render, storage and AI go through interfaces |
| Content files are data | Notes under `content/` are exempt from the 120-line rule (a DSA note is long by nature) |

**Base:** the System Design Playbook's architecture (Vite + React 19 + TypeScript, `features/` folders, `design-system/`, HashRouter). Files stay under 120 lines.

---

## 1. Feature checklist

Each feature has an ID so we can talk about it and ship it in batches. Tick them off as they land.

### A. App shell

- [x] **A1 Shell:** top bar with Read / Track / Settings, theme toggle (light and dark), animated route transitions.
- [x] **A2 Search (⌘K):** one palette across every topic, problem, fundamental and (later) your applications. *Covers DSA problems, DSA concepts, System Design topics, systems and the playbook. Applications are not in it yet.*
- [x] **A3 Onboarding:** first-run screen that explains the two halves and asks for your first target (year and role). Skippable.
- [x] **A4 Size and style checks:** the 120-line and no-inline-style script, typecheck and build, all in `npm run check` and in GitHub Actions.

### B. Read: content

- [ ] **B1 Topic registry:** each topic is a folder under `content/` with a small manifest. Adding JS, Node or Docker later means adding a folder, not code. *Partly done: `src/features/content/topics.ts` lists topics, but each topic's routes are still wired by hand. Finish when System Design lands as the second topic.*
- [x] **B2 Reader layout:** Markdown pages (Tailwind Typography) with a jump-to-section table of contents, code highlighting, and an "interview questions" section at the end. *Scroll-spy still to do.*
- [x] **B3 DSA:** sheet index, concept pages, problem pages (understand, predict, hints, solution, complexity, interview script), search by title or pattern, filters for has-notes / due / not-revised, night-before cheat sheet. *A difficulty filter is still to do.*
- [x] **B4 DSA code runner:** write TypeScript in the browser, run it against the problem's tests.
- [x] **B5 System Design fundamentals:** the 67 topics, in study order.
- [x] **B6 System Design systems:** write-ups plus clickable reference diagrams.
- [x] **B7 Practice canvas:** whiteboard with a 45-minute phase timer and a self-check against the reference. *Also open as a blank board at Read → System Design → Canvas.*
- [x] **B8 Playbook:** mindset, clarifying questions, checklists.
- [x] **B9 Drill:** flashcards built from every interview question across all topics. *System Design questions only for now; DSA interview questions can join later.*
- [x] **B10 Progress:** "how well did you know it?" rating, spaced-repetition queue, practice heatmap and streak (stored locally).

### C. Track: targets and applications

- [x] **C1 Years:** the tracker is grouped by year (2026, 2025…). Switch years with a segmented control.
- [x] **C2 Targets:** inside a year, one or more targets, for example "SDE-2 Frontend". Each target holds your criteria:
  - salary range (minimum and ideal)
  - locations and work mode (remote, hybrid, onsite)
  - culture wants and deal-breakers
  - company size and stage, tech stack you prefer
  - bare-minimum requirements, as a checklist
- [x] **C3 Applications:** company, role, JD link and text, source (referral, LinkedIn, career page), resume version, applied date, next action.
- [x] **C4 Status flow:** Wishlist → Applied → Screening → Interviewing → Offer, with three distinct endings: **Rejected without interview**, **Rejected after interview** (with the round it ended at), **Withdrawn**. Plus Ghosted (no reply after N days). *An application still at Applied after N days (21 by default, set in Settings) is flagged "No reply yet"; you mark it Ghosted yourself.*
- [x] **C5 Fit category:** Strong fit / Borderline / Below bar, computed from the target's criteria (and editable by hand). Shows *why*: which criteria passed or failed. *With nothing known about an opening yet, there is no verdict.*
- [x] **C6 Board and filters:** kanban by status, plus filters for year, target, fit, status, month applied, source. Saved filter presets. *Also a list view. Cards move by changing the status on the application page (no drag and drop yet).*
- [x] **C7 Application page:** timeline of every event, the JD, notes, rounds, prep material. Prep material (F5) sits on the same page.
- [x] **C8 Rounds:** date, type (screen, DSA, system design, behavioural, hiring manager), interviewer, questions asked (tagged by topic), how each went, their feedback, your reflection.
- [x] **C9 Insights:** funnel per year and target (applied → screen → interview → offer), rejection breakdown, most-asked topics, weak topics linked straight to the content pages to revise.
- [x] **C10 Calendar strip:** upcoming interviews for the month. *Also dated next steps. Shown above the board only when something is coming in the next 30 days.*

### D. Track: career journal

- [x] **D1 Roles:** your work history by year and company (for example Acme, 2019–2023).
- [x] **D2 Accomplishments:** per year: what you did, situation, action, measurable result, skills tags, and a "strongest" star.
- [x] **D3 Resume builder view:** pick a target, see the accomplishments that match its stack and level, copy them as resume bullets.
- [x] **D4 Story bank:** turn accomplishments into interview stories, linked to the rounds where you used them.
- [x] **D5 Resume files:** keep each resume version and see which applications used it.

### E. Storage

- [x] **E1 Storage interface:** the UI talks to one `TrackerStore` interface, so the backend can change without UI changes. *Client side: `TrackerStore` (file API, or this browser when there is no API). Server side: `TrackerRepo`, so Postgres only adds an adapter.*
- [x] **E2 Files (default):** a local Node API saves to JSON files in `data/` (git-ignored). Zero setup: `npm run dev` and it works. *Served by a Vite plugin (dev and preview), one file `data/tracker.json`, atomic writes, refuses stale writes from another tab, answers only on localhost.*
- [x] **E3 Postgres (optional, superseded by E6):** `docker compose up` starts Postgres and the same API with the Postgres adapter. *The document is one jsonb row; the revision check is inside the UPDATE. `docker compose up db` plus `DATABASE_URL` also works with `npm run dev`. The adapter was tested against Postgres 16; the `app` image build was not run here.*
- [x] **E4 Export and import:** one JSON file with everything, for backup or moving machines.
- [x] **E5 Demo data:** `npm run seed:demo` fills in a fake journey so new people can look around. *Also a "Look around with demo data" button on first run, and Settings → Start over.*
- [x] **E6 Postgres only (2026-12-20):** the JSON files and the browser-only fallback are gone. The web and desktop apps use one Postgres (`npm run db`, or `DATABASE_URL`): the tracker in `tracker_document`, DSA progress and system-design boards, drill and playbook in `app_state` (`/api/state/<key>`, `src/shared/lib/syncedDoc.ts`), and the AI memory in pgvector. Each document has a revision. A refused save is replayed on the newer copy (app state), or the tracker reloads. Both apps refetch on window focus. Old `data/tracker.json`: `npm run tracker:import -- <file>`. Old localStorage progress is merged in on first load.

### F. AI

- [x] **F1 Provider settings:** choose a provider and paste a key in Settings (stored only in your local `.env` on the server, never in the browser). Supported:
  - **Anthropic API key** (from console.anthropic.com)
  - **Claude Code** with your Claude subscription: the local server calls `claude -p` in headless mode, so no API key is needed if you are logged in to Claude Code
  - **OpenAI-compatible** key
  - **Ollama** (fully local, free, smaller models)
- [x] **F2 Local pre-filter (optional):** a small local model via Ollama cleans what you typed: pulls out the structured fields and strips private details (phone, email, comp numbers) before anything goes to a cloud model.
- [x] **F3 Quick add:** one text box. You type "Applied to Acme for SDE-2 frontend via referral from Riya, JD link …". The AI turns it into a draft application; you confirm before it is saved. Nothing is written without your OK.
- [x] **F4 Company research:** for an application: culture, salary range for the role and location, locations, size, recent news. Then a fit verdict against your target's criteria, with sources linked.
- [x] **F5 Interview prep hub:** when you get the call: the company's process, number of rounds, what each round covers, questions people have reported online for each round (with source links), and links into the matching content pages.
- [x] **F6 Round review:** after you log a round, the AI gives strengths, gaps, and what to revise, linked to content.
- [x] **F7 Resume bullet polish:** rewrite a journal accomplishment as a sharp bullet for a given JD.
- [x] **F8 Graceful without AI:** everything above has a manual path. The app is fully usable with no provider set.

### G. Voice

- [x] **G1 Speak to add:** press and hold, speak, and it feeds the Quick add box (F3). Browser speech recognition first; local Whisper later as a private option.
- [x] **G2 Speak a round debrief:** talk through how an interview went right after it; it becomes a round log (C8) draft.

### H. More content (as you ingest it)

- [x] **H1** JavaScript questions *168 questions in 17 sections under `content/questions/javascript/`, each tagged basic, intermediate or advanced, with a hide-answers self-test mode and ⌘K search.*
- [x] **H2** Node.js questions *49 questions in 7 sections. React (63 questions, 9 sections) and design patterns (37 questions: OOP, principles, the 23 classic patterns) landed in the same shape. `npm run check:questions` validates every file.*
- [ ] **H3** Docker questions
- [ ] **H4** Kubernetes, AWS, cloud: later

---

## 2. Phases

Each phase ends with something you can run and use.

| Phase | Batch | Delivers |
|---|---|---|
| **0. Foundation** | Skeleton | New shell (A1, A4), design system, Tailwind + Motion, CI |
| **1. Read: DSA** | B1–B4, B10 | DSA fully readable and practicable in the new UI |
| **2. Read: System Design** | B5–B9, A2 | System Design ported, search, drill |
| **3. Track: core** | E1, E2, E4, C1–C7, A3 | Years, targets, applications, status flow, fit category, board and filters, file storage |
| **4. Track: depth** | C8–C10, E3, E5 | Rounds, insights, calendar, Postgres option, demo data |
| **5. Career journal** | D1–D5 | Year-by-year accomplishments, resume builder, story bank |
| **6. AI** | F1–F8 | Providers, quick add, research, prep hub, round review |
| **7. Voice** | G1–G2 | Speak to add, spoken debriefs |
| **Ongoing** | H1–H4 | New topics as you hand them over |

---

## 3. Phase 8 onward: an AI-first tracker

The tracker today works, but it reads like a CRUD app: plus buttons, forms, a year picker, and dropdowns that each look different. The goal is the opposite: you talk, and the app files it. Forms stay only as a fallback for editing what the AI filed.

**The shape of the AI flow (every batch builds on it):**
1. **Hear:** speech to text in the browser (or a local Whisper model when set up).
2. **Guard:** a local model (Ollama) first checks the request is in scope: job search, prep, interviews, career journal, resume. Anything else gets a polite "this app doesn't do that", and nothing leaves the machine.
3. **Shrink:** the local model cleans the text, strips private details, and pulls only the records that matter (retrieval over your own data), so a paid model gets a short, focused prompt instead of everything.
4. **Act:** the chosen model (Claude through your subscription or API key, ChatGPT, Gemini, or the local model alone) answers with a typed action: log a round, move an application, add an accomplishment, draft a resume.
5. **Confirm:** you see what it will change and accept it, edit it, or say what's wrong.

### Batch 8.1: polish what exists (small, no AI)
- [x] **I1 One dropdown:** a single `Select` (and a `Combobox` for typed lists) in the design system, used everywhere: stage, filters, targets, journal, resume, AI settings, System Design. Same height, radius, chevron, menu and keyboard behaviour.
- [x] **I2 One tag style:** status and stage chips come from one `StatusBadge` with one tone table, the same on the board, the list, the detail page and Coming up.
- [x] **I3 Header icons:** the Settings gear reads as a second theme button. Use a clearer settings icon (sliders) so only one sun or moon remains.
- [x] **I4 Board drag and drop:** drag a card between columns to change its stage (keyboard too), with a short undo toast. Dropping on Closed asks which ending. *Native drag and drop plus Alt + arrow keys on a focused card; a toast undoes the move by restoring the application as it was.*

### Batch 8.2: no more years to create
- [x] **I5 Years come from dates:** an application belongs to the year of its applied date (or the date it was added). Remove the "add a year" plus button and the stored `years` list. The year switcher lists only years that have records, newest first, plus this year. *An "All" view is left out for now.*
- [x] **I6 Migration:** existing data keeps working: the old `year` field is dropped on load, and dates decide. *A record with no dates at all keeps its old year as its created date.*
- [x] **I7 Clearer endings:** stages stay Wishlist, Applied, Screening, Interviewing, Offer, plus endings: rejected without an interview, rejected after a named round, offer with its figures, withdrawn, ghosted. *An offer keeps base, bonus, stock a year and a one-time joining bonus, the dates and the decision (deciding, negotiating, accepted, declined), and is read against the target's floor and ideal. Rejected after interview defaults to the latest round that has happened, with the logged rounds suggested. The assistant can log an offer by talking.*

### Batch 8.3: the assistant (the core of the vision)
- [x] **I8 One assistant panel:** a talk or type box on every Track page (and ⌘J), replacing the plus buttons. "I applied to Northwind Labs for the frontend role, here's the link" creates the application; "Move Orbit Health to interviewing" moves it.
- [x] **I9 Guardrail:** the local scope check from step 2 above, with a clear refusal message and a setting to run it without a local model (a smaller paid call instead).
- [x] **I10 Actions, not free text:** the model returns one of a fixed set of actions (create, update, move, log round, log feedback, add accomplishment, set target, tailor resume). Each is validated, previewed, then applied, and written to the timeline as "added by voice".
- [x] **I11 Matching:** "Northwind", "Northwind Labs, the platform role" or a requisition id find the right application; when two match, it asks which.
- [x] **I12 Targets by talking:** "This year I want an SDE-2 frontend role in Bengaluru, 40 to 50 lakh, remote or hybrid" sets the target. The plus button goes. *Done as a panel above every Track page (⌘J to focus, hold the mic and let go to send). With AI on, the form becomes a quiet "add by hand" link; without AI it stays the main way in. Each step is previewed and can be dropped; the conversation keeps its last six turns. The scope check runs on the local Ollama model set for the pre-filter, and falls back to the main model's own in-scope flag.*

### Batch 8.4: the interview debrief conversation
- [x] **I13 Guided debrief:** after a round, the assistant interviews you: which round, how long it ran (and if it overran), each question asked, what you answered, how it went, what the interviewer or HR said, and how you felt. You talk; it asks only for what's missing.
- [x] **I14 Review and learnings:** the model scores the round against your answers: what was strong, the gaps, and the topics to practise, linked to Read notes and question banks. Learnings roll up into Insights.
- [x] **I15 Rounds by date:** rounds stay ordered by date; "I moved to the next round" adds the next one from the expected process.

### Batch 8.5: the company prep hub
- [x] **I16 The process, written out:** for each application, the expected rounds in order, what each looks like, its usual difficulty, and questions candidates have reported publicly, each with its source link. Research runs through the web-enabled provider, cached per company.
- [x] **I17 Linked practice:** every reported question links to the matching Read note or question bank answer when one exists.

### Batch 8.6: journal and resume
- [x] **I18 Journal by talking, by year:** what you did each year in depth, promotions and why, bonuses and awards, certifications. The assistant asks for the outcome, the number and the how, so each entry can become a resume bullet.
- [x] **I19 Bullets by lane:** accomplishments become bullets in the shape "accomplished X, measured by Y, by doing Z", tagged frontend, backend, full stack, cloud or leadership. Rules: one line, a real number or scope, no invented facts, no em dashes, ATS-safe plain text.
- [x] **I20 Tailor to a job:** paste the job link; the assistant scores your bullets against it, shows which to use and in what order, and drafts a one-page resume. You approve the choice.
- [x] **I21 Document view and PDF:** the resume renders as a clean document page (a Docs-like single column, standard headings), with Print and Download PDF. The file is named `First_Last_Company_Resume.pdf` from your profile name and the company.

### Batch 8.7: local retrieval and token savings
- [x] **I22 Local embeddings:** a local embedding model (Ollama) indexes applications, rounds, debriefs, journal entries and Read notes. With Postgres it uses pgvector; with the file store, a small vector file in `data/`.
- [x] **I23 Context packing:** every paid call gets only the top matching records, summarised locally, with a token estimate shown in Settings so you can see what each request costs.
- [x] **I24 AI insights:** Insights becomes a written weekly read: where you stand, what keeps coming up in interviews, and what to revise next.

### Order and size

| Batch | Size | Needs |
|---|---|---|
| 8.1 Polish | Small | Nothing |
| 8.2 Years from dates | Small | Nothing |
| 8.3 Assistant | Large | 8.1 |
| 8.4 Debrief | Medium | 8.3 |
| 8.5 Prep hub | Medium | 8.3 |
| 8.6 Journal and resume | Large | 8.3 |
| 8.7 Retrieval | Medium | 8.3, Ollama installed |

## 4. Phase 9: Job Scout

One click finds open jobs that fit the target, inside the tracker, using your own Claude instead of a paid job site. Its rules: search the whole market, be honest about concerns, never apply for you.

### Batch 9.1: the scout
- [x] **J1 One click:** Track → Job Scout runs one Claude web search per place plus one outside the preferences, three at a time, in the server, so it survives a page change. Stop ends it.
- [x] **J2 Checked links:** each link is opened once from this machine. Closed jobs are dropped; links that cannot be read are marked for you to check.
- [x] **J3 The card:** pay and its source, rating, company type, stability, experience, skills you have and miss, the fit and its reasons.
- [x] **J4 Lists and filters:** my preferences, other matches, on my board, hidden; filter, group and sort. Preferences start from the target and can be changed for the scout alone.
- [x] **J5 To the board:** a job becomes a wishlist application with everything already filled in.

### Batch 9.2: jobs straight from company boards
- [x] **J6 Board feeds:** read the public Greenhouse, Lever, Ashby and SmartRecruiters feeds for a list of companies you keep. These are live openings with real links and need no AI to find; Claude only fills in pay, rating and culture.
- [x] **J7 Company list:** companies to follow, with your own added by link and new ones added when a web search finds them. *All of them are read on every run: it takes under a minute, so no rotation is needed. Workday, Amazon, Google and Microsoft have no shared public feed and are left to the web search.*

### Batch 9.3: every morning
- [x] **J8 Daily run:** an optional run at a set time while the app is open, with a notification: "6 new jobs, 2 match your preferences". *Off until you turn it on. The news also shows inside the app, because macOS refuses notifications from an unsigned Electron run from source. A run missed while the app was closed starts when you next open it that day.*
- [x] **J9 What changed:** new since last time, now closed, and pay updated. *A job is closed when its company board no longer lists it and its page is not there, or when its link says so.*

### Batch 9.4: decide faster
- [x] **J10 Compare:** two or three jobs side by side on pay, rating, stability and fit. *"Best" marks a row's winner only when it is clearly ahead.*
- [x] **J11 Learn from choices:** ask why a job was hidden, and use the reasons in the next search. *"Not this company" applies at once. Other reasons become a suggestion after two jobs, and change nothing until accepted. Every rule can be undone.*
- [x] **J12 Card to resume:** tailor the resume for a job from its card. *Works without AI by ranking the bullets on the job's skills. With AI, the posting is read from the company's board, since many job pages are empty to a page reader.*
- [x] **J13 Beyond the list:** search public job sites by skill, so companies you do not follow count too. *Himalayas, Workable, SmartRecruiters and Amazon Jobs. Workday turns programs away, and LinkedIn and Naukri do not offer this, so they are left to the web search through Claude.*
