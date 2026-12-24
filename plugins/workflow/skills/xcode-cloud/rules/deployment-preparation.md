---
title: Deployment preparation
impact: HIGH
tags: archive, testflight, app-store, clean-build, restrict-editing
---

**Rule**: Archive with Deployment Preparation **TestFlight and App Store**, and keep **TestFlight (Internal Testing Only)** for throwaway builds. Add a post-action that delivers the build to the internal tester group. Add external testers only when the user asks for them, and turn on Clean only for a workflow that sends to external testers. Turn on Restrict Editing for every archive workflow.

| Setting | Main | Release Fix |
|---------|------|-------------|
| Deployment Preparation | TestFlight and App Store | TestFlight and App Store |
| TestFlight post-action | Internal group; external group if chosen at setup | Internal group |
| Clean | Off; on when it sends to external testers | Off |
| Restrict Editing | On | On |

### Incorrect

```text
Release: Archive iOS — Deployment Preparation: TestFlight (Internal Testing Only)
```

The build reaches testers, but it can never be submitted to App Review, so a fix built this way has to be built again before it ships.

### Correct

```text
Release Fix → App Store Connect: Archive iOS — Deployment Preparation: TestFlight and App Store
  Post-action: TestFlight Internal Testing → internal group
```

### Why This Matters

**TestFlight and App Store** produces one build that can go to internal testers, external testers and App Review. Choosing it on every archive means the build your testers approved is the build you submit. **TestFlight (Internal Testing Only)** suits throwaway builds (nightlies, experiments), which this workflow set does not have.

Deployment Preparation decides where a build can go, and the post-action decides who gets it in TestFlight. A build delivered to internal testers stays eligible for App Review, so describe the workflow by what it archives for: TestFlight and the App Store.

Keep the post-action when the group has automatic distribution turned on. That setting covers builds uploaded from Xcode. Builds from Xcode Cloud reach a group through the post-action, or when someone adds them in App Store Connect.

Internal testers get builds straight away. External testing goes through Beta App Review, so it is a deliberate choice, not a default.

Xcode Cloud caches each build's derived data and reuses it unless Clean is on, which can make a build much faster. Apple requires Clean for a workflow with an external TestFlight post-action, so only that case pays for it.

Apple requires Restrict Editing for a build to be eligible for App Review or notarization. It also stops anyone from changing a shipping workflow without the right role.

### Alternatives

The internal post-action is optional when builds go straight to App Review, or when someone prefers to choose which builds testers get and adds those to the group in App Store Connect.

Apple's guide to distribution workflows suggests Clean for every distribution workflow, not only external testing. A team that has been caught by a stale cache can turn Clean on for Main and Release Fix and accept slower builds. A Mac app distributed outside the Mac App Store adds a Notarize post-action to its macOS archive.
