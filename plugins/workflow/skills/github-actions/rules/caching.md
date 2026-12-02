---
title: Caching
impact: MEDIUM
tags: caching, dependencies, setup-actions, performance
---

**Rule**: Cache package manager dependencies to speed up workflow runs — enable it on the setup action for Node.js, Python, Go, or whichever ecosystem the workflow uses. A setup action with no caching is worth flagging; caching genuinely does not pay off only where the dependency set is trivial or changes on nearly every run.

**Exception**: `pnpm/setup` leaves store caching off by default, and that is not a finding — `references/pnpm.md` covers when to opt in with `cache: true`.

### Incorrect

```yaml
# No caching — downloads all dependencies every run
- uses: actions/setup-node@<full-SHA>  # <latest release>
  with:
    node-version: 'lts/*'
- run: <pm> install --frozen-lockfile
```

### Correct

```yaml
# Caching enabled — reuses dependencies across runs
- uses: actions/setup-node@<full-SHA>  # <latest release>
  with:
    node-version: 'lts/*'
    cache: '<pm>'
- run: <pm> install --frozen-lockfile
```

### Cache Parameters by Ecosystem

| Setup Action | Cache Parameter |
|-------------|----------------|
| `actions/setup-node` | `cache: 'pnpm'` / `'npm'` / `'yarn'` |
| `pnpm/setup` | off by default (exception above); `cache: true` to opt in |
| `nubjs/setup-nub` | auto-enabled; `cache: false` to disable |
| `actions/setup-python` | `cache: 'pip'` / `'pipenv'` / `'poetry'` |
| `actions/setup-go` | `cache: true` |
| `actions/setup-java` | `cache: 'maven'` / `'gradle'` |

### Why This Matters

Without caching, every workflow run downloads and installs all dependencies from scratch. Caching can reduce install times from minutes to seconds, saving compute minutes and providing faster feedback.
