---
title: Workflow set
impact: HIGH
tags: workflows, naming, release-branches, pull-requests
---

**Rule**: Give each app at most three workflows, named by the branch they build and where the build goes, each with a one-line description. Delete a workflow nobody uses rather than leaving it turned off.

### The three workflows

**Main → App Store Connect** — every push to `main`.
- One archive action per platform the app ships on.
- Deployment Preparation **TestFlight and App Store**, a post-action to the internal tester group ([deployment-preparation.md](deployment-preparation.md)).
- Description: "Archives every push to `main` for App Store Connect and sends it to internal testers."

**Release Fix → App Store Connect** — every push to a branch beginning with `release/`.
- The same actions and Deployment Preparation as Main, internal testers only.
- A fix made on the release branch is merged back into `main` afterwards, or the next version loses it.
- Description: "Archives fixes on `release/*` branches for App Store Connect and sends them to internal testers."

**Pull Request → Tests** — optional, asked at setup.
- One test action per platform, unit tests only ([tests.md](tests.md)).
- Description: "Runs the unit tests on pull requests into `main`."

### Incorrect

```text
Default              disabled   Build iOS
PR Validation        disabled   Test iOS
TestFlight           enabled    Archive iOS (TestFlight and App Store) → internal + external
Release              enabled    Archive iOS (TestFlight Internal Testing Only), never run
```

Two dead workflows, a name that describes the destination but not the branch, and a release workflow whose builds can never be submitted.

### Correct

```text
Main → App Store Connect           Archive iOS (TestFlight and App Store) → internal testers
Release Fix → App Store Connect    Archive iOS (TestFlight and App Store) → internal testers
Pull Request → Tests               Test iOS (scheme's unit-test plan)
```

### Why This Matters

Every build from `main` is a candidate for the App Store, so the release workflow is just Main pointed at another branch: there is nothing to rebuild when a version is ready, only a build to submit. Names that start with the branch tell two archive workflows apart in the Xcode Cloud list, and a description lets someone read the setup without opening each workflow. Turned-off workflows look like configuration that matters, and they drift from the ones that run.

The Release Fix workflow costs nothing until a `release/` branch exists, so set it up from the start rather than during an urgent fix.

### Alternatives

A team that ships from tags rather than release branches can start Release Fix from tags beginning with `release` instead. A project that needs scheduled builds (nightly UI tests on many devices) adds a fourth workflow for that, on a schedule rather than every push. Keep the naming pattern for any extra workflow: the trigger first, then where the build goes.
