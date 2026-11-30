---
title: Audit Fixes
impact: CRITICAL
tags: audit, overrides, resolutions, vulnerabilities, supply-chain
---

**Rule**: Resolve audit findings by updating dependencies within the release-age gate — never with overrides.

### Never Use Overrides

**STOP.** Do not resolve an audit finding with `overrides` (npm, pnpm), `pnpm.overrides`, `resolutions` (yarn) or any other forced version. This includes the commands that write them:

- `pnpm audit --fix` in any form: the default and `--fix=override` write `overrides` to `pnpm-workspace.yaml`, and every mode — `--fix=update` included — adds a too-new patched version to `minimumReleaseAgeExclude`
- `npm pkg set overrides…` and hand edits to `package.json`, `pnpm-workspace.yaml` or `.yarnrc.yml`

An override forces a version onto packages that never asked for it, outlives the advisory, and is the usual route for slipping a too-new release past the gate.

### How to Fix Instead

| Package Manager | Command |
|-----------------|---------|
| pnpm | Read findings with `pnpm audit`, then `pnpm --config.minimum-release-age-strict=true update <direct-dep>` or `pnpm --config.minimum-release-age-strict=true add <direct-dep>@<mature-version>` (see `rules/release-quarantine.md`) |
| npm | `npm audit fix` (without `--force`) |
| yarn | `yarn up <pkg>` / `yarn up -R <pkg>` |
| bun | `bun update <pkg>` |

When the update cannot clear a finding:

1. Update the direct dependency that pulls the vulnerable package to a release that depends on the patched version; for a transitive package, wait for its parent to ship that release
2. If the patched version is still inside the release-age window, the package manager keeps the vulnerable version — leave it, and tell the user the advisory, the patched version and the date it clears the gate
3. If no fixed release exists yet, report the finding and its path; do not force a version

Changing overrides is the user's decision, made by the user.

### Why This Matters

`npm audit fix` already respects `min-release-age`: when the fix is too new, it keeps the vulnerable version, warns and exits non-zero. `pnpm audit --fix` does the opposite — it writes an override, an exclude, or both. Waiting a few days for a patched version to mature is the trade the release-age gate exists to make.
