# pnpm

The pnpm-specific part of the JS/TS hardening path. Load it when `rules/package-manager.md` detects pnpm. The rule files still apply, with `<pm>` = `pnpm` and `<pmx>` = `pnpm dlx`.

## Declare pnpm and Node in `devEngines`

Pinning the toolchain is part of the supply chain: pnpm provisions the version a project declares, so declare both rather than trusting whatever each machine has installed. Skip a field that is already declared.

- **pnpm** — use `devEngines.packageManager`, not `packageManager`: pnpm 11+ and the `pnpm/setup` CI action read it first, and pnpm records the resolved version in `pnpm-lock.yaml`. Pin an exact version rather than a range — resolve the current latest at hardening time (`pnpm view pnpm version`).
- **Node** — declare it in `devEngines.runtime` rather than `.nvmrc` or `engines.node`. pnpm 10.14+ downloads it and records its exact version and checksum in the lockfile, so a tampered download fails verification. Pin it to the current LTS: `pnpm runtime set node lts` (pnpm 11.4+) writes the field; confirm the saved `version` is exact, not a range.

```json
{
  "devEngines": {
    "packageManager": { "name": "pnpm", "version": "<latest>", "onFail": "download" },
    "runtime": { "name": "node", "version": "<current LTS>", "onFail": "download" }
  }
}
```

## A Legacy `packageManager` Field

Migrating `"packageManager": "pnpm@…"` to `devEngines.packageManager` is worthwhile but optional — report it as a recommendation. Keep one declaration, not both: version switchers refuse a project whose two fields disagree.
