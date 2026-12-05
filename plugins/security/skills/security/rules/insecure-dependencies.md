---
title: Insecure Dependencies
impact: HIGH
tags: dependencies, audit, npm, pnpm, yarn, bun, pip, go, rust, cargo, vulnerabilities
---

**Rule**: Check for known vulnerabilities in project dependencies. Use the auditor for the project's ecosystem — detect the language from its manifest (`package.json` / `pyproject.toml` / `go.mod` / `Cargo.toml`) and run the matching tool. Auditing only npm on a Python or Go project silently misses CVEs.

### How to Audit

**JS/TS** (match the package manager):

```bash
npm audit        # or: nub audit / pnpm audit / yarn audit / bun audit

# Check for outdated packages
npm outdated     # or: nub outdated / pnpm outdated / yarn outdated / bun outdated
```

**Python** — `pip-audit`:

```bash
pip-audit                       # audit the current environment
pip-audit -r requirements.txt   # audit a requirements file
```

**Go** — `govulncheck` (from golang.org/x/vuln):

```bash
govulncheck ./...   # reports only vulnerabilities reachable from your code
go list -m -u all   # show available module updates
```

**Rust** — `cargo audit` (from the RustSec `cargo-audit` crate):

```bash
cargo audit   # checks Cargo.lock against the RustSec advisory database
```

### What to Check

- Packages with known CVEs (Critical and High severity)
- Severely outdated packages (multiple major versions behind)
- Packages that have been deprecated or abandoned

### Remediation

- Update vulnerable packages by bumping the dependency to a patched version: `npm audit fix` (without `--force`), or the manager's own update command for that package. Avoid `pnpm audit --fix` and forced versions (`overrides`, `resolutions`) — they hide the finding rather than update the dependency, and can bypass a release-age gate. The `deps` skill's `rules/audit-fixes.md` has the per-manager commands
- Replace abandoned packages with actively maintained alternatives
- Pin dependency versions to avoid unexpected updates
