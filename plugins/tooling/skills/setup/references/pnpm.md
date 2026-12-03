# pnpm

The pnpm-specific part of the JS/TS path. Load it when `rules/package-manager.md` detects pnpm. The rule files still apply, with `<pm>` = `pnpm` and `<pmx>` = `pnpm dlx`.

## Declare pnpm and Node in `devEngines`

Set both up when they are missing, so every machine and CI run uses the same pnpm and Node. Skip a field that is already declared.

- **pnpm** — write `devEngines.packageManager`, not `packageManager`: pnpm 11+ and the `pnpm/setup` CI action read it first, and pnpm records the resolved version in `pnpm-lock.yaml`. Pin an exact version rather than a range — resolve the current latest at setup time (`pnpm view pnpm version`).
- **Node** — declare it in `devEngines.runtime` rather than `.nvmrc` or `engines.node`. pnpm 10.14+ downloads it and records its exact version and checksum in the lockfile. Pin it to the current LTS, resolved at setup time: `pnpm runtime set node lts` (pnpm 11.4+) writes the field; confirm the saved `version` is exact, not a range.

```json
{
  "devEngines": {
    "packageManager": { "name": "pnpm", "version": "<latest>", "onFail": "download" },
    "runtime": { "name": "node", "version": "<current LTS>", "onFail": "download" }
  }
}
```

## A Legacy `packageManager` Field

Migrating `"packageManager": "pnpm@…"` to `devEngines.packageManager` is worthwhile but optional — offer it, and leave the field alone if the user declines. Keep one declaration, not both: version switchers refuse a project whose two fields disagree, so remove `packageManager` in the same change that adds `devEngines.packageManager`.

### Why This Matters

A declared version is what pnpm provisions, so a contributor on another pnpm or Node release gets the declared one rather than whatever is installed globally. CI reads the same fields, so local and CI runs match without a separate version file.

### Alternatives

A project that manages versions with an external tool — mise, asdf, Volta — may keep that tool's file instead of `devEngines.runtime`. Keep it rather than adding a second source of truth, and say so in the summary.
