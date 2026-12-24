---
title: Workflow set
impact: HIGH
tags: workflows, naming, release-branches, pull-requests
---

**Rule**: Give each app at most three workflows, named by the branch they build and where the build goes, each with a one-line description. Delete unused workflows, including ones that are turned off.

### The three workflows

**Main → App Store Connect** — every push to `main`.
- One archive action per platform the app ships on.
- Deployment Preparation **TestFlight and App Store**, and a post-action that delivers each build to the internal tester group ([deployment-preparation.md](deployment-preparation.md)).
- Description: "Archives every push to `main` for TestFlight and the App Store."

**Release Fix → App Store Connect** — every push to a branch beginning with `release/`.
- The same actions and Deployment Preparation as Main, with the internal post-action only.
- Merge a fix made on the release branch back into `main` afterwards, so the next version keeps it.
- Description: "Archives fixes on `release/*` branches for TestFlight and the App Store."

**Pull Request → Tests** — optional, asked at setup.
- One test action per platform, unit tests only ([tests.md](tests.md)).
- Description: "Runs the unit tests on pull requests into `main`."

### Incorrect

```text
Default              disabled   Build iOS
PR Validation        disabled   Test iOS
TestFlight           enabled    Archive iOS (TestFlight and App Store) → internal + external
Release              enabled    Archive iOS (TestFlight Internal Testing Only), 0 runs
```

Two dead workflows, a name that describes only the destination, and a release workflow whose builds stop at internal testers.

### Correct

```text
Main → App Store Connect           Archive iOS (TestFlight and App Store)
Release Fix → App Store Connect    Archive iOS (TestFlight and App Store)
Pull Request → Tests               Test iOS (scheme's unit-test plan)
```

### Why This Matters

Every build from `main` is a candidate for the App Store, so the release workflow is just Main pointed at another branch: when a version is ready, its build already exists and is ready to submit. Names that start with the branch tell two archive workflows apart in the Xcode Cloud list, and a description lets someone understand the setup at a glance. Turned-off workflows look like configuration that matters, and they drift from the ones that run.

The Release Fix workflow uses compute hours only once a `release/` branch exists, so set it up from the start and have it ready for an urgent fix.

### Alternatives

A team that ships from tags can start Release Fix from tags beginning with `release`. A project that needs scheduled builds (nightly UI tests on many devices) adds a fourth workflow for that, started by a schedule. Keep the naming pattern for any extra workflow: the trigger first, then where the build goes.
