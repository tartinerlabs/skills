---
title: Release branches
impact: MEDIUM
tags: release-branches, hotfix, patch, git
---

**Rule**: Cut `release/X.Y` from the commit that shipped as `X.Y.0`. Ship every patch of `X.Y` from that branch, and merge it back into `main` after each patch ships.

### The branch

`main` moves on to the next version as soon as `X.Y.0` ships, so the branch keeps a place to fix `X.Y` without shipping half-finished work. It starts at the shipped commit, not at the tip of `main`, so a patch contains exactly what users have plus the fix.

Name it by major and minor only: `release/1.2` carries `1.2.0`, `1.2.1`, `1.2.2`. Push it, and have CI build every push to `release/*` the same way it builds `main`.

### A patch

1. On `release/X.Y`, raise the patch number in its own commit ([version-numbers.md](version-numbers.md)), and replace the notes with the patch's own lines.
2. Fix the bug, with its notes line in the same commit ([release-notes.md](release-notes.md)).
3. Copy-only fixes during a patch go to `release/X.Y` only: `main` already holds the next version's copy, and gets the fix in the merge.
4. Ship from `release/X.Y` and tag it ([tags.md](tags.md)).
5. Merge `release/X.Y` into `main`. Resolve the version and notes in favour of `main`'s next version; keep the fix.

### Incorrect

A fix committed to `main` and shipped from today's `main`: the patch also ships every unfinished change since the last release.

### Correct

```text
main          ──●──●──●──●──────────●── (merge release/1.2)
                 \                 /
release/1.2       ●(1.2.0)──●──●(1.2.1)
```

### Why This Matters

A patch is urgent, so it must be small and certain. Branching from the shipped commit makes the patch's difference from what users have exactly the fix, and merging back means the next version never loses it.

### Alternatives

While `main` has nothing beyond the shipped version, fix on `main` and ship from there; cut the branch only once `main` has moved on. A team that prefers tags to long-lived branches can branch from the `vX.Y.0` tag when a patch is first needed; the result is the same.
