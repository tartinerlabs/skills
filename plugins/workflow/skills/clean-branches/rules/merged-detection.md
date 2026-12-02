---
title: Merged Detection
impact: HIGH
tags: branches, merged, squash, upstream, git
---

**Rule**: Delete a local branch only when git or the forge proves its work landed. Use git's native pass first, then cover the branches it deliberately skips.

### Sync First

`git fetch --prune` refreshes remote state, so upstreams deleted on the host show as gone. Note the current branch and every branch checked out in a worktree (`git worktree list`) — never delete those.

### Native Pass (git 2.56+)

Preview with `git branch --dry-run --delete-merged <remote>`, then run it without `--dry-run`. It deletes branches whose tip is reachable from their still-existing upstream, and honours `branch.<name>.deleteMerged=false` opt-outs.

On older git, skip to the gap pass.

### Gap Pass

`--delete-merged` skips a branch whose upstream is gone and a branch with no upstream — which is where most merged PR branches end up once the host deletes the head branch. Build candidates from `git branch -vv`: upstreams marked `: gone]`, and branches with no upstream. Keep a candidate only when one of these confirms it landed:

- `git branch --merged <default-branch>` lists it — a fast-forward or merge commit
- Its PR/MR is merged, per the forge guide — this catches squash and rebase merges, whose commits are not reachable from the default branch

### Deleting

Delete with `git branch -d`. A squash-merged branch needs `-D`, which is safe only because the gap pass proved its PR merged.

### Why This Matters

A branch name or age says nothing about whether its work landed. Deleting on evidence alone means a branch holding unmerged commits is never lost, and `-D` is reserved for the case where the forge has already confirmed the merge.
