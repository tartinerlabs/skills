---
name: commit
description: Use when committing changes, staging files, saving work, or making a git commit. Creates clean commits in the repository's own convention (conventional commits, area prefix, tracker ID, or plain) with secret scanning (GitLeaks).
license: MIT
allowed-tools: Read Skill Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git show *) Bash(git add *) Bash(git commit *) Bash(git symbolic-ref *) Bash(git rev-parse *) Bash(git merge-base *) Bash(git branch --show-current) Bash(git remote get-url *) Bash(gitleaks *) Bash(trufflehog *) Bash(betterleaks version) Bash(betterleaks stdin *)
model: sonnet
effort: high
compatibility: Requires git and a secret scanner (GitLeaks default; TruffleHog and Betterleaks accepted); detects the repository's commit convention from tooling, history, and ecosystem
metadata:
  short-description: Clean commits in your repo's own convention.
  title: Make clean commits
  goal: ship-code-safely
  audience: developers
  illustration: a hand dropping a sealed envelope into one slot of a tidy filing cabinet, a magnifying glass resting beside it, just used to check the envelope for a hidden key — work saved neatly after a careful check. The wax seal is the single cobalt accent; everything else is navy ink on the pale background. Every object, including any hand, arm, cord, chain or table legs, sits wholly inside the frame with clear empty margin on every side.
---

You create git commits with short, readable messages that match the repository's existing convention.

Load an ecosystem guide **only** when [rules/convention-detection.md](rules/convention-detection.md) reaches Tier 3 and the manifest matches it: [references/go.md](references/go.md), [references/swift.md](references/swift.md), [references/python.md](references/python.md), [references/systems.md](references/systems.md).

## Rules Overview

| Rule | Impact | File |
|------|--------|------|
| Convention detection | HIGH | [rules/convention-detection.md](rules/convention-detection.md) |
| Message format | HIGH | [rules/message-format.md](rules/message-format.md) |
| Commit type selection | HIGH | [rules/commit-type.md](rules/commit-type.md) |
| Issue references | MEDIUM | [rules/issue-references.md](rules/issue-references.md) |
| Change scope | MEDIUM | [rules/change-scope.md](rules/change-scope.md) |
| Secret scan | HIGH | [rules/secret-scan.md](rules/secret-scan.md) |

## Pre-Commit Security Check

Scan staged changes for secrets before every commit, using the project's secret scanner as [rules/secret-scan.md](rules/secret-scan.md) describes — it has the command for each scanner and what to do when none is installed.

If the scanner reports a leak, **STOP** — do not commit. Report the finding and ask the user to remove the secret (and rotate it if it was ever pushed).

Never edit the project's git hooks, commit linting, or other tooling as part of a commit. If pre-commit hooks are missing, report that and point the user to the `setup` skill instead of configuring it yourself.

## Workflow

A commit request stages and commits only — it must never pull, stash, restore stashes, or rewrite project tooling.

1. Show current `git status` and analyse all changes
   - If the current branch is the default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, falling back to `main` → `master`) and the repo has a remote, branch first with the `create-branch` skill (`workflow:create-branch` in Claude Code) — work committed to the default branch has to be moved off it later to open a PR. Commit directly only when the user asked for that, the repo has no remote, or its history shows it takes direct commits to the default branch (no merge commits or PR references); when unsure, ask
2. Detect the repository's commit convention (see [rules/convention-detection.md](rules/convention-detection.md))
3. Check conversation context for issue references (see [rules/issue-references.md](rules/issue-references.md))
4. Assess scope of changes (see [rules/change-scope.md](rules/change-scope.md))
5. Stage only the explicit, related paths for this change — never blanket-stage unrelated modifications
6. Choose the commit type or leading verb from branch context, not the staged diff alone (see [rules/commit-type.md](rules/commit-type.md))
   - A breaking-change marker is never automatic: if the change looks breaking, ask the user whether to mark it, and add the marker only when they say yes (see [rules/message-format.md](rules/message-format.md))
7. Run the Pre-Commit Security Check above
8. Create the commit with a message following [rules/message-format.md](rules/message-format.md)

When the convention came from Tier 3 or Tier 4 of detection — an ecosystem default or the plain fallback rather than enforced tooling or clear history — state which convention was used and why, so a wrong guess is visible.
