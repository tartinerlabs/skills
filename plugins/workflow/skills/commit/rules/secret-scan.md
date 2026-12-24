---
title: Secret Scan
impact: HIGH
tags: secrets, gitleaks, trufflehog, betterleaks, staged, pre-commit
---

**Rule**: Scan the staged diff with the project's secret scanner before every commit. GitLeaks is the default; TruffleHog and Betterleaks are accepted if the project already uses one. A TruffleHog job in CI alone does not make it the project's scanner.

### Running the Scanner

Run the scanner over staged changes after staging, piping the staged diff into its stdin mode:

- **GitLeaks**: `git diff --cached | gitleaks stdin --redact --verbose`
- **TruffleHog**: `git diff --cached | trufflehog stdin --results=verified,unknown | grep -E '^(Found|Detector Type)'`
- **Betterleaks v2**: `git diff --cached --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ | betterleaks stdin --git-diff --redact`
- **Betterleaks v1**: `git diff --cached | betterleaks stdin --redact --verbose`

For TruffleHog, include `unknown` so credentials it cannot verify online still block the commit, matching GitLeaks. It has no redaction flag and prints the secret on a `Raw result` line, so the `grep` keeps only the lines that name the finding: any output is a leak, and no output is a clean scan.

Piping keeps `git` a plain command, so worktree-isolated sessions accept it; `gitleaks git` and `trufflehog git` pass `git` as an operand and are refused there.

For Betterleaks, `betterleaks version` says which form to use. Add `--config .betterleaks.toml` when the project has that file, since Betterleaks has not picked it up on its own since v1.10. Never pass `-v` to v2: it no longer means verbose, and sends each secret it finds to that secret's provider.

### When the Scanner Reports a Leak

Do not commit — `SKILL.md` makes this a hard stop. Report the finding and ask the user to remove the secret, and to rotate it if it was ever pushed.

### When No Scanner Is Installed

If the scanner command is not found, do not install one implicitly. When the project's pre-commit hook runs a scanner, commit and let the hook scan. Otherwise tell the user no scanner is available, suggest installing one (`brew install gitleaks` or equivalent), and ask before committing unscanned.

### Why This Matters

A secret that reaches a commit is in history, and after a push it is public to everyone with clone access — removing it means rewriting history and rotating the credential. Scanning the staged diff is the last point at which a leak costs nothing to fix.
