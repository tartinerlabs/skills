---
title: Version numbers
impact: HIGH
tags: versioning, semver, build-number
---

**Rule**: Keep the version in one place, as three numbers (`1.0.0`, never `1.0`). Raise it in a commit of its own when a version starts, not when it ships. Let CI number the builds, and never reset that counter.

### One place

Every project type has one natural home for its version: the project file of an app, the manifest of a package. Set it there once and let everything else read it. A second copy (a constant in the code, a target that overrides the project, a docs page) is one more thing to forget at every bump. Where the project type sets the home, its reference says so.

### Three numbers

| Part | Raise it for |
|------|--------------|
| Patch `1.2.1` | Fixes only |
| Minor `1.3.0` | New features, nothing removed |
| Major `2.0.0` | A change users must adapt to: a redesign, a new business model, a removed feature, dropped platforms, or a breaking API |

Start at `1.0.0` for the first release, even where a store accepts `1.0`, so the tag, the store and the project agree from the start.

### Raise it first

Make the version bump the first commit of a new version, with anything else that changes once per version (store copy, review notes, a support matrix). From then on every build of the version carries its number, so testers' feedback and crash reports map to the right version. Raising it at the last minute ships builds whose number belongs to the previous release.

### Build numbers

A build number identifies one build of a version. Let CI assign it from a counter that only goes up, and leave whatever the project file holds at a placeholder. Never reset the counter or reuse a number: stores, crash reports and purchase records rely on it.

### Incorrect

```text
app target         version = 1.0
widget target      version = 1.0          (a second copy, and two-part)
version file       build = 12             (CI shows 240)
```

### Correct

```text
project            version = 1.2.0
                   build = 1              (CI assigns 42, 43, …)
targets            (inherit both)
```

### Why This Matters

The version is how users, support and crash reports name a release. When it lives in one place it changes in one line and can never disagree with itself, and a build number from CI ties every report to one exact build.

### Alternatives

A workspace of several projects that always ship together may hold the version in one shared config file; keep it to that file. A project that builds outside CI sets the build number from a counter that never goes down, such as the commit count on `main`.
