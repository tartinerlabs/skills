---
title: Package Manager
impact: HIGH
tags: package-manager, lockfile, install, scripts, npm, pnpm, yarn, bun, nub
---

**Rule**: In a JS/TS workflow, detect the project's package manager, install with the command that enforces its lockfile, and run scripts through `<pm> run`. Examples in the other rules write `<pm>` for the detected manager and show the install step in its bun form — substitute per the table below.

### Detection

Detect the package manager from the lockfile, in this order: `nub.lock`, `pnpm-lock.yaml`, `bun.lock`/`bun.lockb`, `yarn.lock`, `package-lock.json`. With no lockfile and no `packageManager` field, do not guess: write no install step, and say in the report that the package manager could not be detected, so the caller can pass it as an argument.

A `devEngines.packageManager` or `packageManager` field in `package.json` outranks any lockfile. Yarn still needs `packageManager`, the only field it reads; for pnpm, `references/pnpm.md` covers which field to write. Nub runs in compat-mode over another manager's lockfile, so `nub.lock` alongside `pnpm-lock.yaml` means nub — check the field before concluding from lockfiles alone.

### Install Step

| Detected PM | Install step |
|-------------|--------------|
| bun, yarn (v1) | `<pm> install --frozen-lockfile` |
| npm | `npm ci` |
| yarn (v2+) | `yarn install --immutable` |
| pnpm | none — `pnpm/setup` installs; see `references/pnpm.md` |

Detect yarn's version from `.yarnrc.yml` (present → v2+). For a manager not listed, use its own lockfile-enforcing install.

### Scripts

Write script steps as `<pm> run <script>` — every manager accepts it. The bare form is not portable: `npm build` is not a command, `yarn check` is a yarn v1 built-in, and `bun test` and `bun build` run bun's own test runner and bundler rather than the project's scripts.

Include only the steps whose script exists in `package.json`; a step for a missing script fails the run.

### Incorrect

```yaml
# npm ignores --frozen-lockfile, so this resolves versions afresh
- run: npm install --frozen-lockfile
- run: npm build
```

### Correct

```yaml
- run: npm ci
- run: npm run build
```

### Why This Matters

An install that does not enforce the lockfile lets CI resolve versions nobody reviewed, so a green run no longer describes the committed dependency set. A script step in the wrong form either fails outright or silently runs something other than the project's script.
