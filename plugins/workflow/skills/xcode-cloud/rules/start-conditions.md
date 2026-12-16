---
title: Start conditions
impact: MEDIUM
tags: start-conditions, branches, auto-cancel, files-and-folders, monorepo
---

**Rule**: Start each workflow from one start condition — Branch Changes for `main`, Branch Changes for branches beginning with `release/`, or Pull Request Changes targeting `main` — with Auto-cancel Builds on. Add a Files and Folders condition only in a monorepo, where it starts a build when any of the app's build inputs change: its own folder and every shared package or file it builds from. When those inputs are unclear, leave the filter off.

### Incorrect

```text
Main: Branch Changes → main
  Files and Folders: Any file
  Auto-cancel Builds: off
```

In a repository that also holds a website and a server, every web commit archives the app, and five quick pushes queue five builds.

### Correct

```text
Main → App Store Connect: Branch Changes → main
  Files and Folders: Start a build if any file changes in apps/apple
                     or in packages/shared (a Swift package the app depends on)
  Auto-cancel Builds: on
```

List every folder outside the app's own that it builds from: local Swift packages, a shared workspace, xcconfig files or assets kept elsewhere. Read the project's local package references and file paths to find them. A missing folder means a change the app depends on never reaches testers.

In a repository that holds only the app, leave Files and Folders on its default.

### Why This Matters

Auto-cancel Builds is on by default for a reason: when a newer commit arrives, the older build is already out of date, and finishing it only delays the build you care about. Expect a share of cancelled runs in a busy week; they are not failures.

In a monorepo, commits to other apps would otherwise start an archive and spend compute hours on a build that changes nothing. The folder rule is recursive, so the app's folder covers everything beneath it. The cost runs one way: a filter that is too wide spends some compute hours, but one that is too narrow silently skips a build whose code changed, so when in doubt include the folder or leave the filter off.

### Alternatives

A single-app repository whose docs, tooling or store metadata change often can use the opposite rule instead: **Don't start a build** if all changed files are in `docs/`, `.github/` or similar, or are `*.md`. A start condition's custom conditions can start or skip builds, not both, so pick one direction. Write the rule into the project's docs either way, because a skipped build is otherwise a mystery to the next person.
