# Features in detail

The reference for everything the app does today. For a picture of each screen, see the [README](../README.md); for setup, [WEB_SETUP.md](../WEB_SETUP.md) and [DESKTOP_SETUP.md](../DESKTOP_SETUP.md); for what is coming, [ROADMAP.md](../ROADMAP.md).

## Your journey

The main page, and **Me → Journey**.

- **The number** is *earned* plus *form*. Earned points never go down: education 30, a new role 20, a promotion 40, an award or bonus 20, a certification 15, a piece of work 10, with 5 more for a number and 5 for a strongest entry, and 1 for each active day (at most 15 a month). Form runs from 0 to 100. A busy day lifts it, and ten quiet days in a row halve it.
- **The line:** pick 1M, 3M, 1Y, 5Y or All, drag to move, pinch or hold ⌘/Ctrl and scroll to zoom. Press a day to see its change, the problems you solved and the commits you made.
- **Streak:** days in a row with any work, here or on a connected site. Today never breaks it until the day is over.
- **What you work on:** your topics and projects, from the connected sites.
- **Medals:** ownership, leadership, mentorship, communication and accountability. The app guesses which ones an entry proves, and you confirm. Higher levels need proof from more than one year, and the top one needs a promotion, bonus or award.

### Coding accounts

**Coding accounts** on the journey takes a username or a profile link. Each site is read again about every three hours while the app is open.

| Site | What is read |
|---|---|
| GitHub | The contribution calendar and public commits. Private work counts only if your profile shows it |
| LeetCode | Every day you submitted, totals and topics. Only the last 20 solved problems have names, so the list grows from the day you connect |
| GitLab | The last year of public activity |
| Codeforces | Every submission, solved problem and rating |

There is no sign-in. Removing an account removes everything read from it. LeetCode has no official public interface, so it may stop working one day; what was already read stays.

## The plan

- **Setup:** the start day, 7 days or more, when you wake up and sleep, meals, free time, job applications, study time and subjects. The timetable and the finish date change as you move the sliders.
- **Level check:** rate each topic Blank, Rusty, Got this or Can teach it. After three ratings inside a topic, your results replace your guess.
- **Today:** four sessions, DSA, Concepts, System design and Speaking. Each item says why it is there: due again, missed, new, weak, likely, or reported by candidates.
- **Interview mode:** a round dated in Track, or one added on the plan, changes the mix for the days before it. Questions reported for that company come first.
- **Sessions** show one item at a time with a timer. Say the answer, check it, rate it, and the rating sets when it returns.
- **Timed tests:** contests (Wednesday and Friday), a weekly test (Monday) and a unit test (month end and the last day). A missed test can be taken the next day. The size follows your DSA time. In the review you pick where you got stuck before any hint appears, and missed topics come first for a week.

No AI is needed for any of it.

## Interactive diagrams in the notes

Many System Design pages and every **DBMS and SQL** topic have a diagram you can change. In the DBMS notes:

- **Design:** the three levels of a database, relationships as tables, `ON DELETE` rules, a closure and key finder, and normalization step by step.
- **Transactions:** a crash in the middle of a transfer, five problems at four isolation levels, and a checker that reads any schedule you type, such as `R1(A) W2(A) C1 C2`, draws its precedence graph and names its recovery type.
- **Queries:** relational algebra and SQL one step at a time, an index search with page counts, ranking functions, and joins.

A note adds one with a fenced `widget` block. `npm run check:dbms` checks the rules behind the DBMS diagrams.

## The AI Engineer course

Read → AI Engineer is a course in simple English on how AI works and how to build products with it. Chapters are added one by one; three are ready.

- **Each chapter** starts with the problem and the story behind an idea, then how it works, where it goes wrong, questions with answers, and a small exercise. Links at the end go to the chapters beside it.
- **The tokenizer**, in chapter 3, splits any text the way OpenAI's GPT models do. Pick one of three tokenizers, and see the pieces or their token IDs, with counts of tokens, words and characters. It runs on your computer.
- The chapters are in the search and in the path bar.

A chapter is one numbered Markdown file in `content/ai-engineer/`. `npm run check:course` checks the chapters and the tokenizer.

## The system design playground

Read → System Design → Playground has problems you can break and fix. The first is the **thundering herd**.

1. **Pick what goes wrong:** one hot item expires, many items expire together, or the cache restarts empty.
2. **Send traffic.** 30 seconds play in 10. Pause, move the time, or point at a chart to see that moment in the system above it.
3. **Try fixes:** merge the same requests, random expiry times, refresh before expiry, serve the old answer, limit the rebuilds, keep a spare cache. They work together, and each one lists its trade-offs.
4. **Read the result:** three goals, what happened and why, and the numbers beside the same traffic without fixes. The grey line in the charts is that same run.

The traffic, the rebuild time, the number of database connections and the number of servers can be changed too. Every request is followed one by one, and the same settings always give the same run. The model is simple on purpose: every query takes the same time, the cache answers at once, and users do not retry. Nothing here is saved.

## The path bar

Pages inside Read and Plan show their place in the app under the menu, for example `Read / System Design / Fundamentals / Caching`.

- **A name** opens that page, so any level above is one click away.
- **The arrow beside a name** lists every page at that level. With ten pages or more it has a search box. The up and down keys move through the list, and Escape closes it.
- **Go to** appears on the main page of a section and lists the pages inside it.

The list is built from the notes, so a new note, subject or system joins it by itself. Track and Me have their own tabs, so they do not show the bar.

## Undo and redo

⌘Z and ⇧⌘Z, or Ctrl on other systems, and the arrows beside the save status. It covers the last 100 changes on Track, Me and Settings until the app is reloaded. In a text field, ⌘Z still undoes your typing. If the other app saves a change, the history starts again so its work is never lost.

## Your tracker data

- `npm run dev` (or `npm run preview`) also serves a small local API that saves the tracker to `data/tracker.json`. The `data/` folder is git-ignored, so your applications never reach the repo.
- Set `TRACKER_DATA_DIR` to keep the file somewhere else, for example a synced folder.
- A static build with no API (any static host) keeps the tracker in that browser instead. The Track page says which one is in use.
- Settings has **Export backup** and **Import backup**: one JSON file with everything, and **Start over**.
- New here? Click **Look around with demo data** on the Track page, or run `npm run seed:demo`. Every company in it is made up.

## Offers and endings

An application ends as rejected without an interview, rejected after a named round, withdrawn or ghosted. Rejected after interview starts from the latest round that has happened, and suggests the others. Once it reaches Offer, the **Offer** panel keeps the figures, all yearly: base, bonus, stock a year, plus a one-time joining bonus, the dates and where the decision stands. The total is read against your target's floor and ideal, and Insights lists every offer side by side. With AI on you can also say it: "Lumen Pay offered 36 lakh base and 3.6 bonus, reply by Friday". With **Clean my notes** on, figures are hidden before they reach a cloud model, so add them in the panel instead. Offer figures never go into the weekly read.

## Career journal

- **Journal** tab: your roles, the year's accomplishments (situation, action, result, the number, skills, a star for the strongest), and interview stories in STAR shape. A story can be marked as told in any logged round, and the round shows it.
- **Journal by talking:** with AI on, tell the journal what happened: a win at work, a promotion, a bonus, an award or a certification. It asks for the outcome, the number and how you did it, one thing at a time, then drafts the bullet and saves the entry under its year and role.
- **Bullets by lane:** each entry is tagged frontend, backend, full stack, cloud or leadership. Every bullet is checked against the same rules: "accomplished X, measured by Y, by doing Z", one line, a real number or scope, no dashes or symbols an applicant tracking system may garble. The journal, polish and tailor tasks all write to those rules and never invent a number.
- **Resume → Pick bullets for a job:** pick a lane and the bullets in it rise to the top. Tick them and set their order. **Tailor to a job** takes the job link (the local server reads the page, so any provider works; paste the text for pages behind a sign-in) and shows what the posting requires, which bullets prove it, in what order and why, and the gaps. **Use these bullets** applies the choice once you approve it, and **Open in the editor** makes a resume of it.
- **Resume editor** (Me → Resume → Open and edit): **Content** holds the header line and every section. Add a section, rename its heading, drag it, hide it or delete it; inside, add jobs, projects or lines, with dates, bullets and links (the text shown, and the address it opens). **Layout** sets the font, sizes, spacing, margins and paper. **Fill one page** picks the size and spacing that end the content at the bottom margin. The page beside it is exactly what **Download PDF** gives, named `First_Last_Company_Resume.pdf`. It saves as you type, and **Make a copy** starts the next company's resume from this one.
- A new resume starts from your saved roles, bullets, skills, education and awards. Editing it does not change them. You can also load one from `private/resumes/<company>/resume.json` with `npm run me:import -- private`.
- Type a resume's name in an application's Resume field, and the list shows how many applications used it and how many reached an interview.

## AI (optional)

Pick a provider in **Settings → AI**. The settings, keys included, are saved to `.env` in the project folder (git-ignored), and the browser is only told whether a key is set.

| Provider | What you need | Web search |
|---|---|---|
| Anthropic API key | A key from console.anthropic.com. Default model `claude-opus-5-5` | Yes, with sources |
| Claude Code | The `claude` command, logged in with your Claude subscription. No key | Yes |
| OpenAI-compatible | A base URL, key and model (OpenAI, OpenRouter, LM Studio…) | No |
| Ollama | Ollama running locally and a pulled model. Free, nothing leaves the machine | No |

What it does, always as a suggestion you confirm:

- **The assistant** above every Track page (⌘J): say or type what happened ("I applied to Acme for SDE-2 today", "move Orbit Health to interviewing", "my target is SDE-2 frontend, 40 lakh, Bengaluru"). It shows the changes it will make; nothing is saved until you press Apply. Off-topic requests are refused, by a local Ollama model when one is set, before any paid model is called.
- **Company research** and **Interview prep** on an application: culture, pay, size and news with sources; the company's rounds with questions people reported, linked into the Read notes. Research can fill empty facts, which updates the fit verdict.
- **Prep hub:** the prep lists the rounds in order, what each looks like, how hard candidates report it and how long it runs, with the rounds you have done ticked off. Each reported question links to where it was reported and, when a DSA problem, concept, System Design page or question bank answer covers it, to that note ("Practise: …"). Matching is plain word overlap, done in the browser with no model call. Prep is cached per company: a second application to the same company offers **Use it** instead of researching again.
- **Review this round** inside a logged round: strengths, gaps and what to revise.
- **Polish with AI** on an accomplishment: a sharper bullet, aimed at one application's job description.
- **Clean my notes** (optional): before your own words go to a cloud model, emails, phone numbers and pay figures are stripped. Set a local Ollama model to also remove names.

- **Weekly read** at the top of Insights: a short written read of the week, covering where you stand this year, what keeps coming up in interviews, and what to revise next, each linked to the notes. One read is kept per week; **Write again** replaces it.

**Local memory (optional).** Set an Ollama embedding model in Settings (for example `nomic-embed-text`, after `ollama pull nomic-embed-text`). The tracker then indexes your applications, rounds with answers and feedback, journal entries, stories and the Read notes on your machine. With Postgres the vectors go in a `memory_vectors` table (needs the pgvector extension); otherwise in `data/vectors.json`. Only changed records are embedded again. Round reviews and the weekly read then get just the closest few records instead of everything, shortened by the local cleaning model when one is set. Settings shows what is indexed and a token estimate for each recent call, so you can see what a request costs.

With no provider, none of this shows and everything works by hand. In Docker, set the same variables (`AI_PROVIDER`, `ANTHROPIC_API_KEY`, …) in `.env` before `docker compose up`; Claude Code is not available inside the container.

## Voice (optional)

Where the browser has speech recognition (Chrome, Edge, Safari), a mic button appears. Press and hold it, talk, and let go.

- **Talk to the assistant:** hold the mic next to it and speak; letting go sends what it heard.
- **Guided debrief:** with AI on, **Debrief a round** opens a conversation about the latest round that has happened (or the next one in the company's process). It asks one thing at a time, only what is still missing: the round, how long it ran against the plan, each question and what you answered, what the interviewer or HR said, and how you feel. The draft fills in as you talk. **Save and review** saves the round and asks for a review of your answers right away; what to practise from every review collects under Insights, linked to the notes.
- **Next round:** once a company's prep is built, **Next: <round>** adds the next round from its expected process. Telling the assistant "I moved to the next round" does the same. Rounds stay in date order.
- **Debrief:** in a round that has happened, talk it through: what they asked, how each part went, what they said. With AI on, **Fill in the round** turns it into questions, feedback and a reflection, added after what you already wrote. Without AI, **Add to reflection** keeps the text as it is.

Nothing is saved until you press Save. The browser turns speech into text, and Chrome and Edge do that on their own servers. If that matters to you, type the debrief instead: it works the same way.

## Postgres instead of a file (optional)

```bash
docker compose up          # the app on http://localhost:5180, tracker in Postgres
```

Or keep `npm run dev` and only run the database:

```bash
docker compose up db
```

```bash
DATABASE_URL=postgres://notes:notes@localhost:5434/notes npm run dev
```

Both ports listen on this machine only. Set `POSTGRES_PASSWORD` to change the default password. Data lives in the `notes-pg` Docker volume.
