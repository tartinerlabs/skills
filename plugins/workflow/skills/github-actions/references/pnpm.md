# pnpm CI Workflow

CI template for JS/TS projects that use pnpm. Detected per `rules/package-manager.md` — a `pnpm-lock.yaml`, or pnpm declared in `package.json`. Pin every action to a full commit SHA per `rules/action-pinning.md`, and keep the `permissions` and `concurrency` blocks from the shared rules.

## Declare pnpm and Node in `devEngines`

The workflow reads both versions from `package.json`, so CI runs the same pnpm and Node as every local machine.

- **pnpm** — prefer `devEngines.packageManager` over `packageManager`: pnpm 11+ and `pnpm/setup` read it first, and pnpm records the resolved version in `pnpm-lock.yaml`. Pin an exact version rather than a range — resolve the current latest at setup time (`pnpm view pnpm version`) and write `{ "name": "pnpm", "version": "<latest>", "onFail": "download" }`. Migrating a legacy `"packageManager": "pnpm@…"` is worthwhile but optional; keep one declaration, not both — version switchers refuse a project whose two fields disagree.
- **Node** — declare it in `devEngines.runtime` rather than `.nvmrc` or `engines.node` (pnpm 10.14+ downloads it and records its checksum in the lockfile), pinned to the current LTS resolved at setup time. `pnpm runtime set node lts` (pnpm 11.4+) writes the field; confirm the saved `version` is exact, not a range.

```json
{
  "devEngines": {
    "packageManager": { "name": "pnpm", "version": "<latest>", "onFail": "download" },
    "runtime": { "name": "node", "version": "<current LTS>", "onFail": "download" }
  }
}
```

## Template

`pnpm/setup` replaces `actions/setup-node` and the install step. With no inputs it installs pnpm from `devEngines.packageManager`, every runtime in `devEngines.runtime`, then runs `pnpm install`.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<full-SHA>  # <latest release>
      - uses: pnpm/setup@<full-SHA>  # <latest release>
      - run: pnpm run check
      - run: pnpm run test
      - run: pnpm run build
```

Keep only the script steps whose script exists in `package.json`. Resolve `pnpm/setup`'s latest release and its commit SHA at setup time rather than copying one from here: `gh api repos/pnpm/setup/releases/latest --jq '.tag_name'`, then `gh api repos/pnpm/setup/commits/<tag> --jq '.sha'`.

## Version Support

`pnpm/setup` installs pnpm 11 and newer only — it relies on pnpm's self-contained release binaries and the `pnpm runtime` command. For a project on pnpm 10 or older, use `pnpm/action-setup` with `actions/setup-node` and the install step from `rules/package-manager.md`, or upgrade pnpm first. pnpm 11 publishes no binary for Intel macOS, so a `macos-*` Intel runner needs pnpm 12 or newer.

## Inputs Worth Knowing

Run on the defaults unless one of these applies:

| Input | When |
|-------|------|
| `runtime: node@${{ matrix.node }}` | A Node version matrix — deliberately overrides the `devEngines.runtime` pin so each cell gets its own Node (`rules/matrix.md`) |
| `working-directory: <dir>` | The project's `package.json` is not at the repository root (a site in `docs/`). Without it the install finds no manifest, prints `Already up to date` and exits 0 having installed nothing. A project inside a pnpm workspace does not need it |
| `require-lockfile: true` | Fail unless `pnpm-lock.yaml` already describes the install; runs `pnpm install --frozen-lockfile` |
| `install: false` | A job that only needs pnpm itself, such as `pnpm audit` |
| `cache: true` | See Caching below |

The action also reads `.node-version`, `.nvmrc` and `.tool-versions` when `devEngines.runtime` declares no Node. Prefer moving the version into `devEngines.runtime` over relying on that fallback.

## Caching

`pnpm/setup` runs with store caching off by default — do not flag it under `rules/caching.md`. It still caches pnpm's lockfile verification on every run, and a project that wants the store cached opts in with `cache: true`. With an exact pnpm version, `cache: true` also caches the pnpm executable.

The exception lapses when an install downloads from a metered or rate-limited source — a licensed registry, or a postinstall script fetching from a quota'd CDN (HeroUI Pro counts every uncached install against a daily download limit). Each uncached run spends quota, so flag `pnpm/setup` on its defaults there and opt in with `cache: true`. Where a postinstall script does the download, the store alone is not enough — an empty `node_modules` re-runs the script — so also cache `node_modules` with `actions/cache`, keyed on the lockfile hash.
