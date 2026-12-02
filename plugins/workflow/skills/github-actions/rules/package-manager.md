---
title: Package Manager
impact: HIGH
tags: package-manager, lockfile, install, scripts, npm, pnpm, yarn, bun, nub
---

**Rule**: In a JS/TS workflow, detect the project's package manager, install with the command that enforces its lockfile, and run scripts through `<pm> run`. Examples in the other rules write `<pm>` for the detected manager and show the install step in its pnpm/bun form — substitute per the table below.

### Detection

Detect the package manager from the lockfile, in this order: `nub.lock`, `pnpm-lock.yaml`, `bun.lock`/`bun.lockb`, `yarn.lock`, `package-lock.json`. With no lockfile, ask.

A `devEngines.packageManager` or `packageManager` field in `package.json` outranks any lockfile. For pnpm, prefer `devEngines.packageManager` over `packageManager`: pnpm 11+ and the `pnpm/setup` action read it first, and pnpm records the resolved version in `pnpm-lock.yaml`. Pin an exact version rather than a range, so every machine and CI run uses the same pnpm — resolve the current latest at setup time (`pnpm view pnpm version`) and write it as `{ "name": "pnpm", "version": "<latest>", "onFail": "download" }`. The same goes for the runtime: declare Node in `devEngines.runtime` (pnpm 10.14+ downloads it and records its checksum in the lockfile) rather than `.nvmrc` or `engines.node`, pinned to the current LTS resolved at setup time — `pnpm runtime set node lts` (pnpm 11.4+) writes the field; confirm the saved `version` is exact, not a range. Write that field when declaring pnpm; migrating a legacy `"packageManager": "pnpm@…"` is worthwhile but optional. Keep one declaration, not both — version switchers refuse a project whose two fields disagree. Yarn still needs `packageManager`, the only field it reads. Nub runs in compat-mode over another manager's lockfile, so `nub.lock` alongside `pnpm-lock.yaml` means nub — check the field before concluding from lockfiles alone.

### Install Step

| Detected PM | Install step |
|-------------|--------------|
| pnpm, bun, yarn (v1) | `<pm> install --frozen-lockfile` |
| npm | `npm ci` |
| yarn (v2+) | `yarn install --immutable` |

Detect yarn's version from `.yarnrc.yml` (present → v2+). For a manager not listed, use its own lockfile-enforcing install.

With pnpm, the `pnpm/setup` action replaces both the `actions/setup-node` step and the install step: with no inputs it installs pnpm from `devEngines.packageManager` and Node from `devEngines.runtime`, then runs `pnpm install` (see `rules/node-version.md`).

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
