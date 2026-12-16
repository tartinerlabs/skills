---
title: Environment
impact: LOW
tags: xcode-version, macos-version, custom-aliases, environment-variables
---

**Rule**: Build with the latest released Xcode and macOS. Choose a specific or beta version only when the app needs it — for example a beta Xcode to build for a new device or OS before its release — and move back to the latest release as soon as it ships.

### Incorrect

```text
Main:         Xcode 26.4 (pinned since last spring)
Release Fix:  Xcode 27 beta 3 (pinned for a feature that has since shipped)
```

The two workflows now build the same code with different toolchains, so a fix can pass on one and fail on the other.

### Correct

```text
Main:         Latest Release
Release Fix:  Latest Release
```

When a version must be chosen, set it on every workflow at once with a custom alias, and note in the project's docs why and when to remove it.

### Why This Matters

The latest release keeps Xcode Cloud in step with the Xcode developers run locally, and with the minimum SDK App Store Connect requires for new submissions, which Apple raises over time. A pinned version is easy to forget until a submission is refused. Using one setting for every workflow means a build that passes on a release branch also passes on `main`.

### Alternatives

A custom alias (for example "Shipping Xcode") lets several workflows share one chosen version and change it in one place. Shared environment variables do the same for values every workflow needs. Use them when a team runs many workflows across several apps.
