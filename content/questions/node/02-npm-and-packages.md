---
title: npm and packages
summary: What npm is, package.json, dependencies vs devDependencies, updating dependencies safely, and semantic versioning.
---

## What is npm? {basic}

**In one line:** npm is Node's package manager: a public registry of packages, plus the command-line tool that installs them, records them in `package.json` and a lockfile, and runs project scripts.

```bash
npm init -y                 # create package.json
npm install express         # add a dependency
npm install -D vitest       # add a dev dependency
npm ci                      # clean, exact install from the lockfile (CI and Docker)
npm run build               # run a script
npx some-cli                # run a package's binary without installing it globally
npm outdated; npm audit     # check for newer versions and known vulnerabilities
```

Alternatives with the same registry: pnpm (fast, disk-efficient, strict about undeclared dependencies) and Yarn.

**Traps:**
- Committing `node_modules`; commit `package-lock.json` instead.
- `npm install` in CI can change the lockfile; `npm ci` fails if `package.json` and the lockfile disagree, which is what you want there.

## What are the key fields of package.json? {basic}

```json
{
  "name": "orders-api",
  "version": "1.4.2",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "exports": { ".": "./dist/index.js" },
  "bin": { "orders": "./bin/cli.js" },
  "scripts": { "dev": "node --watch src/index.js", "test": "vitest", "build": "tsc" },
  "dependencies": { "express": "^5.1.0" },
  "devDependencies": { "vitest": "^4.0.0" },
  "peerDependencies": { "react": ">=18" },
  "engines": { "node": ">=22" },
  "files": ["dist"]
}
```

| Field | Purpose |
|---|---|
| `name`, `version` | Package identity (semver) |
| `private` | Prevents accidental publishing |
| `type` | `module` makes `.js` files ES modules; default is CommonJS |
| `main`, `exports` | Entry points; `exports` also hides internal files |
| `bin` | Command-line executables |
| `scripts` | Named commands, with `pre`/`post` hooks |
| `dependencies` / `devDependencies` / `peerDependencies` | What to install, and for whom |
| `engines` | Supported Node versions |
| `files` | What gets published |

## What is the difference between dependencies and devDependencies? {basic}

**In one line:** `dependencies` are needed for the code to run in production; `devDependencies` are needed only to develop, build and test it.

| dependencies | devDependencies |
|---|---|
| express, pg, zod, react | typescript, vitest, eslint, vite, @types/* |

```bash
npm install pg            # → dependencies
npm install -D eslint     # → devDependencies
npm ci --omit=dev         # production install: dev dependencies skipped
```

**Why it matters:** smaller production installs and container images, a smaller attack surface, faster deploys. When you publish a library, users install only its `dependencies`.

Also: `peerDependencies` say "the host app must provide this" (a React component library does not bundle its own React), and `optionalDependencies` may fail to install without failing the whole install.

**Traps:**
- For a frontend app bundled at build time, the split matters less (everything is bundled), but keep it consistent.
- Putting a runtime package in devDependencies works locally and crashes in production.

## How do you keep a project's packages up to date safely? {basic}

```bash
npm outdated                  # current, wanted (within your range) and latest versions
npm update                    # update within the semver ranges in package.json
npm install express@latest    # move to a new major deliberately
npx npm-check-updates -i      # interactive upgrades across majors
npm audit fix                 # apply security fixes that stay within ranges
```

**A safe process:**
1. Read the changelog and migration guide for major versions.
2. Update a few packages at a time, not everything at once.
3. Run the tests, type checks and a build; check the app.
4. Commit `package.json` and the lockfile together.
5. Automate with Dependabot or Renovate, which open small pull requests your CI tests.

**Traps:**
- `npm audit fix --force` can install breaking majors without asking.
- Deleting the lockfile to "fix" things upgrades everything at once and hides what changed.

## What do the three numbers in a version like 2.4.1 promise? {intermediate}

**In one line:** a version `MAJOR.MINOR.PATCH` promises what kind of change happened: MAJOR for breaking changes, MINOR for new backwards-compatible features, PATCH for backwards-compatible fixes.

```
2.4.1 → 2.4.2   fix: safe
2.4.1 → 2.5.0   new feature: safe
2.4.1 → 3.0.0   breaking: read the migration guide
```

Ranges in `package.json`:

| Range | Allows | Example `^1.2.3` / `~1.2.3` |
|---|---|---|
| `^1.2.3` (npm default) | Minor and patch | `>=1.2.3 <2.0.0` |
| `~1.2.3` | Patch only | `>=1.2.3 <1.3.0` |
| `1.2.3` | Exactly this | |
| `^0.2.3` | Patch only, because 0.x is unstable | `>=0.2.3 <0.3.0` |

Pre-releases look like `3.0.0-beta.1`.

**Traps:**
- Semver is a promise, not a guarantee: a patch can still break you, which is why the lockfile pins exact versions and why tests matter.
