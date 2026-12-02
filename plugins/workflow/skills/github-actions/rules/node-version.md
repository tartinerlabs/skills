---
title: Node Version
impact: MEDIUM
tags: node, lts, setup-node, versioning
---

**Rule**: Prefer LTS aliases over hardcoded version numbers — `lts/*` tracks the current LTS release without manual bumps, so it does not go stale. Exact versions are right when the project pins one deliberately: a `devEngines.runtime`/`.nvmrc`/`engines` constraint to honour, a matrix deliberately testing specific majors, or a reproducibility requirement. Read the version from the project's own pin where it has one; for pnpm, see below.

### Incorrect

```yaml
# Hardcoded version — goes stale, requires manual bumps
- uses: actions/setup-node@<full-SHA>  # <latest release>
  with:
    node-version: '20'

# Version file — extra file to maintain
- uses: actions/setup-node@<full-SHA>  # <latest release>
  with:
    node-version-file: '.node-version'
```

### Correct

```yaml
# LTS alias — always resolves to the latest LTS
- uses: actions/setup-node@<full-SHA>  # <latest release>
  with:
    node-version: 'lts/*'
```

### pnpm

In a pnpm project, `pnpm/setup` installs the Node pinned in `devEngines.runtime` in place of `actions/setup-node` — see `references/pnpm.md`.

### Available Aliases

| Alias | Resolves to |
|-------|-------------|
| `lts/*` | Current LTS (recommended default) |
| `lts/-1` | Previous LTS (for compatibility testing) |
| `latest` | Latest release including non-LTS (avoid in CI) |

### Why This Matters

Hardcoded versions go stale and require manual updates when new LTS releases come out. LTS aliases ensure workflows always use a supported, stable version without maintenance overhead.
