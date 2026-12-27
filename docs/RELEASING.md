# Release checklist

How a change becomes a version, so anyone can see what the first version was and how the app improved after it.

**When to use it:** when a change is ready to commit or to open as a pull request. While a change is still being worked on, skip it: just make the change.

## 1. Pick the version

Versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Look at everything since the last tag and take the highest row that applies.

| Bump | When | Example |
|---|---|---|
| **Major** (2.0.0) | Someone using the app must do something: move data, change setup, or lose a feature with no replacement. Or the owner decides that the release changes what the app is for | The saved data format changes and needs a manual step |
| **Minor** (1.1.0) | Something new to use or read | A new screen, a new question bank |
| **Patch** (1.0.1) | Something that existed now works or looks better | A bug fix, a faster page, a corrected note |
| **None** | Users see no difference | Tests, refactoring, repo files. The changelog is optional |

One pull request is one version, except for a major version, which may be built in parts:

1. Make a `release/x.0.0` branch from `main`.
2. Open one pull request into it for each feature. Each one works by itself: it builds, its checks pass, and it is merged with a merge commit so its commits are kept.
3. The last one brings the version, changelog, documents and screenshots.
4. Open one pull request from `release/x.0.0` into `main`. **Rebase and merge** keeps each commit. The rule that protects `main` allows only a squash today, which gives one commit, so the owner decides which.

Split by feature, never by size. Do not invent versions, dates or empty commits to make the history look longer.

## 2. Update the documents

- [ ] **Version:** `npm version <major|minor|patch> --no-git-tag-version` updates `package.json` and `package-lock.json`.
- [ ] **[CHANGELOG.md](../CHANGELOG.md):** move the notes from `[Unreleased]` to `[x.y.z] - YYYY-MM-DD`, with one sentence on what the release is about. Leave `[Unreleased]` empty above it.
  - Use only the headings needed: Added, Changed, Deprecated, Removed, Fixed, Security.
  - Say what the user can do now, not which files changed.
  - Update the compare links at the bottom of the file.
- [ ] **[FEATURES.md](FEATURES.md):** matches how the feature works now.
- [ ] **[README.md](../README.md):** the tour, setup steps and project structure are still true.
- [ ] **[ROADMAP.md](../ROADMAP.md):** tick finished items and update "Where it stands today".
- [ ] **Setup guides:** updated if a command, setting or requirement changed.
- [ ] **Screenshots:** every feature a user can see has a picture in the README, and it is retaken when the screen changes (`npm run screenshots`). A new feature adds its screen to `scripts/screenshots/shots.mjs` and its made-up data to `scripts/seed-demo.ts` or `scripts/screenshots/demoStudy.ts`.
- [ ] **Look at each new picture** at full size before staging it. Made-up people, companies, accounts and numbers only. Never take a README picture from your own database.

## 3. Check it

- [ ] `npm run check` passes.
- [ ] New behaviour has a test. A bug fix has a test that failed before the fix, where one is practical.
- [ ] The staged diff has no personal data. Follow the steps in [CLAUDE.md](../CLAUDE.md).
- [ ] New screens were opened in the browser, in light and dark, and at phone width.
- [ ] No leftover debug code, unused files or iCloud copies such as `file 2.ts`.

## 4. Commit and open the pull request

- [ ] A new branch from an up-to-date `main`, named for the work: `feat/resume-editor`, `fix/autosave`, `docs/kafka-notes`.
- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `feat(resume): add a page editor`. A breaking change has `!` before the colon.
- [ ] The pull request title is written the same way. Pull requests into `main` are squashed (except a major version), so the title becomes the line in the history of `main`.
- [ ] The description says what changed, why, how it was checked, and the version.
- [ ] GitHub's checks are green.

## 5. After the merge

The owner decides when to merge and publish. Then:

- [ ] If the merge is on a later day than the changelog says, correct the date before merging.
- [ ] Tag the merge commit on `main`: `git tag -a vX.Y.Z -m "X.Y.Z"`, then `git push origin vX.Y.Z`.
- [ ] Publish a GitHub Release from that tag, with the changelog section as its text.
- [ ] Delete the merged branch.

Never move or reuse a published tag. If a release is wrong, fix it in the next patch.
