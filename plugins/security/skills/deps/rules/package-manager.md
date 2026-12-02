---
title: Package Manager
impact: HIGH
tags: package-manager, lockfile, devEngines, npm, pnpm, yarn, bun, nub
---

**Rule**: Detect the project's package manager before running or writing any command, and use it for everything. The other rule files write `<pm>` for the detected manager and `<pmx>` for its ephemeral package runner — `rules/package-runner.md` has the runner mapping.

### Detection

Detect the package manager from the lockfile, in this order: `nub.lock`, `pnpm-lock.yaml`, `bun.lock`/`bun.lockb`, `yarn.lock`, `package-lock.json`. With no lockfile, ask.

A `devEngines.packageManager` or `packageManager` field in `package.json` outranks any lockfile. For pnpm, load `references/pnpm.md` — it covers declaring pnpm and Node in `devEngines`. Yarn still needs `packageManager`, the only field it reads. Nub runs in compat-mode over another manager's lockfile, so `nub.lock` alongside `pnpm-lock.yaml` means nub — check the field before concluding from lockfiles alone.

### Why This Matters

Each manager enforces its own lockfile, store integrity, registry configuration and release-age settings. A command run through a different manager skips all of them, so the hardening applied here would not apply to that install.
