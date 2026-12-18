---
title: Tags and forge releases
impact: MEDIUM
tags: git-tags, github-releases, gitlab-releases
---

**Rule**: Tag the commit that shipped `vX.Y.Z`, with an annotated message naming the project and version (and the build number, where it has one), and publish a forge release on that tag whose body is the version's notes.

### The tag

- **Which commit**: the one the shipped build was made from. Not the latest commit, and not a later commit that only touched copy.
- **When**: once the version is shipped or handed to review, so the tag marks what users get. If the build changes after that, move the tag before others fetch it, or tag only after approval; pick one and keep it.
- **Message**: `<Name> X.Y.Z`, plus `(build N)` where builds are numbered, so the tag leads to the exact build in crash reports and store records.
- **Annotated**, never lightweight, and pushed on its own.

Ask before creating or pushing a tag: a pushed tag is shared history, and moving it later surprises anyone who fetched it.

### The forge release

Create the release on the tag, named `<Name> X.Y.Z`. Mark it latest only when it is the newest version: a patch to an older line, such as `1.2.1` after `1.3.0` shipped, must not replace it. Include:

1. One line with the build number (if any) and the date it shipped.
2. The version's notes, as written in their one source ([release-notes.md](release-notes.md)).

Read the remote to pick the forge: GitHub releases are created with `gh release create`, GitLab ones with `glab release create`.

### Incorrect

```text
git tag v1.2.0            # lightweight, on today's main, three commits after the build
```

### Correct

```text
git tag -a v1.2.0 <build-commit> -m "MyApp 1.2.0 (build 42)"
```

### Why This Matters

The tag answers "what code did users get in 1.2.0?" when a crash report or a support email names only the version. The build number ties it to the exact build, and the release page gives everyone the same notes users saw.

### Alternatives

A project whose CI builds from tags creates the tag before the build; the tag then marks the candidate. Keep the message format either way. A package registry that publishes from tags makes the tag the release itself; the forge release still carries the notes.
