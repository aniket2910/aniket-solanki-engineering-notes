# Changelog

Every notable change to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html): a major version for a rewrite, a change that needs you to move your data, or a release that changes what the app is for, a minor version for new features, a patch for fixes.

## [Unreleased]

## [2.4.0] - 2027-01-02

The start of a course on how AI works.

### Added

- **AI Engineer**, a new course in Read, in simple English. The first three chapters are the evolution of AI, whether ChatGPT knows or guesses, and the secret language of LLMs (Large Language Models). Each ends with questions and an exercise.
- **A live tokenizer** in the third chapter: type any text and see the tokens a GPT model reads, with their IDs and counts. It runs on your computer.
- The chapters are in the search and the path bar.

## [2.3.0] - 2027-01-02

A place to break a system and learn how to fix it.

### Added

- **System design playground**, in System Design. Pick what goes wrong, send 30 seconds of traffic, watch the system fail, then switch on fixes and compare the result with the run without them.
- **Thundering herd**, the first problem: a hot item expires, many items expire together, or the cache restarts empty. Six fixes, each with how it works, why, why not and what it costs. You can change the traffic, the rebuild time, the database connections and the number of servers. An answer to say in an interview and five follow-up questions are below it.
- The caching note links to the playground, and it is in the search.

## [2.2.0] - 2027-01-02

Move between subjects, sections and pages without going back to the start.

### Added

- **Path bar** on every page inside Read and Plan. It shows where you are, for example Read / System Design / Fundamentals / Caching. Click a name to go up, use its arrow to open another page at the same level, or use **Go to** for the pages inside a section. Long lists have a search box.

### Changed

- The path bar replaces the separate back links on notes, problems, systems and question pages.

## [2.1.0] - 2027-01-02

Databases, from the first definition to the questions that test real depth.

### Added

- **DBMS and SQL**, a new subject in Read: 71 questions in 12 topics, from the ER model, keys and normalization to transactions, locking, indexing, window functions, joins and changing a big table safely. Each answer has a one-line definition first, and the follow-ups an interviewer asks next.
- **13 interactive diagrams** in those notes. Crash a money transfer, compare isolation levels, check a schedule, find a key, normalize a table, or search with and without an index.

## [2.0.0] - 2026-12-27

From notes and a tracker to a daily plan and a picture of your whole career. Nothing to move: your data from 1.1.0 works as it is.

### Added

- **Your journey**, now the main page: one line that rises and falls each day, from your education, roles, wins, study days and coding accounts. Zoom from ten years to two weeks, and press a day to see what you did.
- **Coding accounts:** connect GitHub, LeetCode, GitLab or Codeforces with a username. Contributions and solved problems join your line and your streak, with your topics and projects.
- **Medals** for ownership, leadership, mentorship, communication and accountability, earned with proof from your own entries. Entries can now have a month.
- **Plan:** what to revise each day, from your hours, your level in each topic and your next interview, in sessions with a timer. **Interview mode** changes the mix before a round.
- **Timed DSA tests:** contests, a weekly test and a unit test, with a review of where you got stuck.
- **Low-level design:** 29 questions in four sections. The code in the designs is run by the checks.
- **Undo and redo** on Track, Me and Settings, with ⌘Z and ⇧⌘Z (Ctrl on other systems) or the arrows beside the save status and in the resume editor. After a delete or a move on the board, a message offers **Undo**. It covers the last 100 changes and lasts until the app is reloaded. In a text field, ⌘Z still undoes your typing.
- A page that fails now shows a message and a way back, with the menu still there.

### Changed

- Dates, times, minutes and sliders use the app's own controls instead of the browser's.
- Revision ratings have clearer names: Blank, Rusty, Got this and Can teach it. Your old ratings are kept.
- The streak on the DSA page counts every kind of work, not only DSA.

### Fixed

- Comparing jobs in Job Scout could show a blank page in recent versions of Chrome.
- Cards and fields have their intended round corners again.

## [1.1.0] - 2026-12-26

One editor for the whole resume, with a PDF that matches the preview.

### Added

- **Resume editor**: one place for everything on a resume, beside the exact page. Add, rename, reorder, hide or delete any section (experience, projects, skills, achievements, education, certifications or your own), with entries, dates, bullets and links whose text and address you set.
- **Resume layout**: font, font size, line, section and bullet spacing, all margins, paper, and the position of dates and header. **Fill one page** sizes the text and spacing so the content ends at the bottom margin.
- Each resume is saved on its own as you type, and can be copied for the next company. `npm run me:import` also loads them from `private/resumes/**/resume.json`.

### Changed

- The resume preview and the PDF now draw the same layout, so line breaks and page ends match.
- **Pick bullets for a job** (the former Builder) opens its choice in the editor. The editor replaces **Arrange and download** and its Print button; print the downloaded PDF instead.

### Fixed

- Leaving a page within half a second of typing no longer loses the last edit in pages that save as you type.

## [1.0.0] - 2026-12-25

The first release.

### Added

- **One app, web and desktop**: Read (DSA sheet, System Design, question banks for JavaScript, React, Node.js and design patterns) and Track (applications, rounds, targets, insights, offers), with ⌘K search.
- Optional AI for research, prep, tailoring and talking to the tracker (Anthropic key, Claude Code CLI, OpenAI-compatible endpoint or Ollama).
- Local Postgres in Docker, shared by the web and desktop apps, with export, import and backups.
- The macOS desktop app (Electron) running the same server and UI.
- README with screenshots.
- **Me**, a section for everything about you, private to your local database: Profile, Experience, Skills, Answers and Resume. The same pages in the web and desktop apps.
- **Me → Experience** shows each year's work and wins, opening on the newest year with entries, plus Roles and STAR stories.
- **Me → Skills** edits the resume's skill groups (label and items), with reordering and suggested group names.
- **Me → Answers**, your own interview answers by topic (introduction, why leaving and gaps, resume bullets, behavioral, HR call, salary, questions to ask), with Hide answers for practice.
- **Resume PDF built in the app** (jsPDF, no AI, no print dialog), with real selectable text and clickable links, in three templates: Classic, Compact and Traditional (Times on US Letter with narrow margins, a capitalised name, blue links, ruled headings, justified text, short dates, and bold leads in Education and Achievements). The on-screen preview uses the template's own paper size, margins and font.
- **Resume links with a display name**: each profile link has a label and a URL, printed as the label and linked to the URL.
- **Resume rules tab**: the X/Y/Z formula and seven bullet rules. The bullet check also flags "I" and "we".
- **Interview communication**, a question bank in Read: how to answer out loud, from the introduction and career gaps to defending resume bullets, behavioral, the HR call, salary negotiation and questions to ask. Labelled Opening, Follow-up and Deep probe instead of basic, intermediate and advanced.
- `npm run me:import -- private` loads answers (Markdown) and profile and experience (`me.json`) from the git-ignored `private/` folder into the database. It backs up first and can be re-run without duplicating. `was` renames an entry, and `roles` updates the roles you already have.
- App icon (a path rising to a flag) for the favicon, the Apple touch icon, the macOS dock in development and the packaged desktop app.
- **Arrange and download**: arrange a resume beside its live preview. Drag the header items, bullets and skill groups into order, and pick which header items and skill groups this resume shows. Drag a bullet past a role to show it under that role on this resume only, so a win from your last job can lead your current one. Your saved experience and skills stay as they are.
- **Header links in one tap**: + Portfolio, GitHub, LinkedIn, LeetCode, X or any other link, added from the resume header and saved to your profile.
- **Me → Card**, a professional card in 3D. It tilts toward the pointer with light sliding across it and turns over to show its back. It comes in three finishes (Graphite, Aurora, Ivory), with your headline and a stack of up to six skills, and downloads as a sharp PNG drawn in the app.
- Drag-to-reorder lists that also work with the arrow keys, and a spring as items make room.
- **Track → Job Scout**: one click searches the web for open jobs through Claude (your subscription or an API key), one search per place you want plus one outside your preferences. Each card shows pay (stated or an estimate, with its source), employee rating, company type (product, global capability centre, service), stability, experience asked, the skills you have and miss, and the fit verdict with its reasons. Filter by company type, location, skill, pay, rating and culture, group and sort, hide a job, or add it to the board. Links are checked and closed jobs dropped. A run carries on if you leave the page.
- **Company job boards in Job Scout**: every run reads the public Greenhouse, Lever, Ashby and SmartRecruiters boards of about 120 companies directly, with no AI and no login, and keeps the jobs that match your role, skills, places and experience. Add a company by pasting its careers link, or remove one. With Claude connected, pay, ratings and stability are then looked up for these jobs.
- **Daily run in Job Scout**: turn it on, pick a time, and it runs by itself once a day while the app is open (or when you next open it), with a message in the app when there are new jobs, plus a system notification where macOS allows it (it refuses them for `npm run desktop`, which runs an unsigned Electron). The desktop app lets its page send notifications; every other permission stays blocked.
- **Job Scout finds companies you do not follow**: it also searches Himalayas, Workable, SmartRecruiters and Amazon Jobs by your skills, without AI, and reads 64 more company boards. Client and contract work is marked, and each card says where the job was found.
- **Fresh jobs first in Job Scout**: jobs are ordered by the day they were posted, grouped as fresh (last 7 days), last 30 days and older, with a "Fresh" mark and a posting date filter.
- **Compare jobs**: tick two or three Job Scout cards to see them side by side, with the best pay, rating and skill match marked.
- **Job Scout learns from what you hide**: Hide asks why. It then suggests rules such as avoiding a skill or raising your pay floor, which you accept or turn down and can undo.
- **Tailor resume from a job card**: opens the resume builder set up for that job, with your bullets ranked by the skills it asks for.
- **What changed in Job Scout**: each run says how many jobs are new, closed or have a new pay range. Closed jobs move to their own tab, and a filter shows only the new ones.
- **Cloud and DevOps**, a question bank in Read: AWS basics, compute (EC2, ECS, EKS, Lambda), S3, RDS and Secrets Manager, Docker, Kubernetes, CI/CD and observability, including how to answer when a platform team ran the infrastructure.
- **Messaging and Kafka**, a question bank in Read: messaging explained from JavaScript, Kafka, RabbitMQ, SQS, and how to choose between them.
- **Daily database backups**: `npm run db` also runs a small job that saves the whole database to a dated folder outside the repo and refreshes today's copy every hour. `npm run db:restore -- <date>` goes back to any day, after saving the current data. The database starts again by itself after Docker restarts.
- The cloud and messaging banks give the **full form of a short form where you meet it**, in each answer, so there's no separate glossary to look up.

## Before 1.0.0

These stages had no version numbers. The dates come from the commit history.

- **December 2026:** the web and desktop apps with the job tracker, then the Me section and Job Scout.
- **November 2026:** the notes became an app for revision, starting with the DSA sheet (Arrays, then Linked List).
- **September 2026:** notes on React, JavaScript, AI engineering, research papers and storytelling, and a React practice playground.
- **May to July 2026:** the start, as a repository of DSA notes and solved problems.

[Unreleased]: ../../compare/v2.4.0...HEAD
[2.4.0]: ../../compare/v2.3.0...v2.4.0
[2.3.0]: ../../compare/v2.2.0...v2.3.0
[2.2.0]: ../../compare/v2.1.0...v2.2.0
[2.1.0]: ../../compare/v2.0.0...v2.1.0
[2.0.0]: ../../compare/v1.1.0...v2.0.0
[1.1.0]: ../../compare/v1.0.0...v1.1.0
[1.0.0]: ../../releases/tag/v1.0.0
