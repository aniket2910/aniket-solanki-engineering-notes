# Rules for this repo

This repository is public. Read this before every commit, push or pull request.

## No personal data in git

Never put the owner's personal data in a tracked file, commit message, branch name, pull request or screenshot. This holds without being asked each time.

Personal data means:

- Contact details: email, phone, home address, personal profile links.
- Work history: employers, clients, job titles with dates, projects done at work, and anything about past or current jobs.
- Resume text, interview answers, introductions and stories.
- Salary, offers and pay targets.
- Job search details: companies, interview rounds, recruiters, results.
- Education details, private notes, passwords, tokens and `.env` values.

The owner's name and GitHub username already in the README, licence and repo address are fine.

## Where it goes instead

- `private/`: answers, resumes, `me.json`, job search settings. Git ignores it.
- The local Postgres database, `data/` and `backups/`: also never committed.
- Code, tests, docs, placeholders and screenshots use made-up people and companies, such as "Asha Rao", "Orbit", "Northwind" or `a@example.com`.

## Before every commit

1. Stage files by name after reading `git status`. Never use `git add -f` on an ignored file.
2. Read the whole staged diff (`git diff --cached`), including new files, tests and placeholder text.
3. Search the staged diff for the real values in `private/` (email, phone, employers, schools, companies, pay figures, resume sentences). Do not print those values in the commit, the pull request or this file.
4. If anything personal is found, move it to `private/` or replace it with a made-up example, then check again.
5. If it is unclear whether something is personal, leave it out and ask.
6. Commit with the GitHub noreply email, never a personal address.

## Branches

- Work on a new branch and open a pull request into `main`. Do not commit straight to `main`.
- Push only the branch made for the change. Never push other local branches or old history, and never skip the git hooks.
- Commit messages follow Conventional Commits, for example `feat(resume): add a page editor`.
