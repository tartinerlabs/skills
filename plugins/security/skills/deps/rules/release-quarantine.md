---
title: Release Quarantine
impact: CRITICAL
tags: minimum-release-age, quarantine, pnpm, npm, yarn, bun, supply-chain
---

**Rule**: Quarantine newly published packages by requiring a minimum age before installation, and respect that gate on every install, add, update and audit fix. The gate is non-negotiable.

### Respecting the Gate

**STOP.** Never weaken, bypass or work around a release-age gate, for any reason, including a requested version, a security fix, a failing install or a user-facing deadline. Specifically, never:

- pass a flag that shortens or skips it: `--minimum-release-age`, `--config.minimum-release-age`, `--min-release-age`, `--before`, `--no-time-gate`, `--minimum-release-age-excludes`, `--no-minimum-release-age-strict`
- set an environment variable that does the same: `PNPM_CONFIG_MINIMUM_RELEASE_AGE`, `npm_config_min_release_age`, `npm_config_before`
- lower, remove or exclude from it in config: `minimumReleaseAge`, `minimumReleaseAgeExclude`, `minimumReleaseAgeStrict: false`, `min-release-age`, `min-release-age-exclude`, `before`, `npmMinimalAgeGate`, `npmPreapprovedPackages`, `minimumReleaseAgeExcludes`
- keep an exclude the package manager wrote itself — revert it
- pin a version, edit the lockfile by hand, or add an override to land a too-new version

On pnpm, run `add`, `install`, `update` and `dlx` with strict mode in effect. `minimumReleaseAgeStrict` defaults to `true` only when `minimumReleaseAge` is set explicitly; under pnpm's built-in 1440-minute default it is `false`, so pnpm silently falls back to a too-new version and may add it to `minimumReleaseAgeExclude`. If the project sets neither `minimumReleaseAge` nor `minimumReleaseAgeStrict: true` in `pnpm-workspace.yaml`, pass the flag right after `pnpm`: `pnpm --config.minimum-release-age-strict=true add <pkg>`. A too-new version then fails with `ERR_PNPM_NO_MATURE_MATCHING_VERSION`.

When the package manager refuses a version as too new:

1. Look up publish times — `pnpm view <pkg> time --json`, `npm view <pkg> time --json`, or the manager's equivalent
2. Install the newest version that has already cleared the gate
3. Tell the user which version is held back and the date it clears, so they can update then

Changing the gate is the user's decision, made by the user — never propose a bypass as the fix. That includes your reply: do not describe how to exclude a package, lower the age or pass a flag, even as an option for the user to apply. If the user asks how, say the setting lives in their package-manager config and leave the edit to them.

### Configuration

For pnpm, add to `pnpm-workspace.yaml` (value in **minutes**; 4320 = 3 days). Setting it explicitly also turns strict mode on; write it anyway so the intent is visible:

```yaml
minimumReleaseAge: 4320
minimumReleaseAgeStrict: true
```

For npm, add to `.npmrc` (value in **days**):

```ini
min-release-age=3
```

For yarn (4.12+), add to `.yarnrc.yml` (a duration; defaults to `1d`):

```yaml
npmMinimalAgeGate: 3d
```

For bun, add to `bunfig.toml` (value in **seconds**):

```toml
[install]
minimumReleaseAge = 259200
```

For nub, the window is already on — the key is camelCase and takes a duration unit:

```ini
minimumReleaseAge=72h
```

### Package Manager Support

| Package Manager | Default | Config |
|-----------------|---------|--------|
| nub | On (24h) | `minimumReleaseAge` in `.npmrc` |
| pnpm | 1440 minutes, not strict | `minimumReleaseAge` + `minimumReleaseAgeStrict` in `pnpm-workspace.yaml` |
| npm | Off | `min-release-age` in `.npmrc` |
| yarn (4.12+) | `1d` | `npmMinimalAgeGate` in `.yarnrc.yml` |
| bun | Off | `minimumReleaseAge` in `bunfig.toml` |

On a manager or version without support, say so in the summary rather than skipping silently. A gate that is already configured passes this rule's check; raise it only if the user wants a longer window.

### What It Does

Prevents installation of packages published less than 3 days ago. Only affects new installs and version bumps — packages already in the lockfile are unaffected.

### Why This Matters

Many supply chain attacks exploit a narrow window after publication:
- **Protestware** — maintainers publish destructive updates that get reverted quickly
- **Typosquatting** — malicious packages mimicking popular names are reported and removed within days
- **Account compromise** — hijacked maintainer accounts publish backdoors that are caught by the community

A 3-day quarantine gives the community time to detect and flag malicious releases before they reach your project. One bypass is enough to let a compromised release in, which is why the gate has no exceptions an agent may grant.
