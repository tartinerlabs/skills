---
title: Secret Scanning & Pre-Commit Hook
impact: HIGH
tags: secrets, gitleaks, trufflehog, history, pre-commit, husky
---

**Rule**: Scan both the working tree and git history with the project's secret scanner, and check that the same scanner runs in the pre-commit hook. GitLeaks is the default; TruffleHog is used when the project already uses it.

### Scanning the Working Tree

```bash
gitleaks dir --redact --verbose
```

`--redact` keeps the secret's value out of the output; the file, line and rule are enough to report. TruffleHog has no redaction flag and prints the value on a `Raw result` line, so keep only the lines that locate the finding:

```bash
trufflehog filesystem . --results=verified,unknown | grep -E '^(Found|Detector Type|File|Line)'
```

### Scanning History

History scanning is read-only, so it is allowed while auditing:

```bash
gitleaks git --redact --verbose
```

On a long-lived repo this can take several minutes. Say so before starting rather than after, and skip it if the user would rather not wait — but report that it was skipped, so a clean result is never mistaken for a scanned one.

### Checking the Pre-Commit Hook

Check whether the pre-commit hook exists and already runs a scanner (e.g. `.husky/pre-commit` contains `gitleaks`). Report a missing scanner as a HIGH finding.

### Wiring the Scanner In (when asked)

- **JS/TS** — set up Husky and add `gitleaks git --staged --redact --verbose` before any `lint-staged` command
- **Other languages** — add the same scanner command to that ecosystem's pre-commit tooling (e.g. a `pre-commit` hook for Python, or a plain `.git/hooks/pre-commit` otherwise)

If the hook uses the legacy `gitleaks protect` command (deprecated and non-redacting), rewrite it to `gitleaks git --staged --redact --verbose`.

### Alternatives

A project that deliberately uses a different scanner already has the control — report that and leave it alone rather than swapping it for GitLeaks.

### Why This Matters

A secret in the working tree is one `git add` from being permanent; a secret in history is already public to anyone with clone access. The pre-commit scanner is the control that stops either from recurring.
