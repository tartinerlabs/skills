---
title: Secret Scanning & Pre-Commit Hook
impact: HIGH
tags: secrets, gitleaks, trufflehog, betterleaks, history, pre-commit, husky, ci
---

**Rule**: Scan both the working tree and git history with the project's secret scanner, and check that the same scanner runs in the pre-commit hook. GitLeaks is the default; TruffleHog and Betterleaks are used when the project already uses one. A TruffleHog job in CI alone does not make it the project's scanner.

### Scanning the Working Tree

```bash
gitleaks dir --redact --verbose
```

`--redact` keeps the secret's value out of the output; the file, line and rule are enough to report. TruffleHog has no redaction flag and prints the value on a `Raw result` line, so keep only the lines that locate the finding:

```bash
trufflehog filesystem . --results=verified,unknown | grep -E '^(Found|Detector Type|File|Line)'
```

Betterleaks changed its commands in v2 (`betterleaks version` says which is installed). v1 takes GitLeaks's flags; v2 prints findings by default:

```bash
betterleaks fs . --redact
```

Add `--config .betterleaks.toml` when the project has that file, since Betterleaks has not picked it up on its own since v1.10. Never pass `-v` to v2: it no longer means verbose, and sends each secret it finds to that secret's provider.

### Scanning History

History scanning is read-only, so it is allowed while auditing:

```bash
gitleaks git --redact --verbose
betterleaks git --redact  # v2, when the project uses it
```

On a long-lived repo this can take several minutes. Say so before starting rather than after, and skip it if the user would rather not wait — but report that it was skipped, so a clean result is never mistaken for a scanned one.

### Checking the Pre-Commit Hook

Check whether the pre-commit hook exists and already runs a scanner (e.g. `.husky/pre-commit` contains `gitleaks`). Report a missing scanner as a HIGH finding.

### Checking CI

Look for a scanner in the CI config as well (`.github/workflows/`, `.gitlab-ci.yml`). A hook runs only where it is installed: commits from the forge's web editor, or from a clone without the hook, skip it, and CI is what catches them.

Report a missing CI scan as a LOW finding, since it backs up the hook rather than replacing it. GitHub secret scanning with push protection does a similar job but is a repository setting, so say that no scan was found in the CI config, not that the repository is unprotected. A different scanner in CI from the one in the hook is a deliberate split, not a finding.

### Wiring the Scanner In (when asked)

- **JS/TS** — set up Husky and add the project's scanner before any `lint-staged` command. For GitLeaks that is `gitleaks git --staged --redact --verbose`
- **Other languages** — add the same scanner command to that ecosystem's pre-commit tooling (e.g. a `pre-commit` hook for Python, or a plain `.git/hooks/pre-commit` otherwise)
- **Betterleaks v2** — it has no `--staged`, so use `bash -o pipefail -c 'git diff --cached --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ | betterleaks stdin --git-diff --redact'`
- **CI on GitHub** — add a job that checks out the full history and runs the TruffleHog action with `extra_args: --results=verified`, which fails only on credentials their provider confirms are live. Pin each action to a commit SHA and TruffleHog to a version, looked up with `gh api repos/<owner>/<repo>/releases/latest --jq .tag_name` and `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha` rather than recalled
- **CI elsewhere** — run `trufflehog git file://. --since-commit <base> --branch HEAD --results=verified --fail --fail-on-scan-errors --no-update`. `<base>` is a commit hash, not a branch name: the merge base on a merge request or a new branch, the previous commit on any other push. Without both `--fail` flags the job passes when it finds a secret or cannot read the commits
- **Stricter CI** — running the hook's scanner instead of TruffleHog also catches credentials no provider can confirm, but example ones need allowlisting first

If the hook uses the legacy `gitleaks protect` command (deprecated and non-redacting), rewrite it to `gitleaks git --staged --redact --verbose`.

### Alternatives

A project that deliberately uses a different scanner already has the control — report that and leave it alone rather than swapping it for GitLeaks.

### Why This Matters

A secret in the working tree is one `git add` from being permanent; a secret in history is already public to anyone with clone access. The pre-commit scanner is the control that stops either from recurring.
