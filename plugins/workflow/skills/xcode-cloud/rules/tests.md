---
title: Tests
impact: MEDIUM
tags: test-action, test-plans, entitlements, macos, pull-requests
---

**Rule**: Run tests only in **Pull Request → Tests**, with Use Scheme Settings and a scheme whose default test plan holds the unit tests. Keep UI tests in a separate plan that runs locally or on a schedule. Leave Clean off.

### Incorrect

```text
Pull Request → Tests: Test iOS — Use Scheme Settings
  Scheme's default test plan: unit tests + UI tests on Recommended iPhones
```

Every pull request waits for the UI tests on several simulators, and the slowest, flakiest tests block every merge.

### Correct

```text
Pull Request → Tests: Test iOS — Use Scheme Settings, Required to Pass
  Scheme's default test plan: AppTests.xctestplan (unit tests)
  AppUITests.xctestplan: run locally or from a scheduled workflow
```

### Mac test hosts

Xcode Cloud does not embed a Mac development profile for restricted capabilities such as Keychain Sharing or iCloud, so a macOS test host that asks for them fails to launch. Give the scheme's Test action its own build configuration whose entitlements file leaves those capabilities out, and keep the full entitlements for Archive. Start the configuration's name with `Debug` (for example `DebugCloud`) so Swift packages still build their Debug modules.

### Why This Matters

The pull request check exists to say quickly whether a change breaks something. Unit tests answer that in minutes; UI tests on simulators turn it into a long wait. Use Scheme Settings keeps the test list in the project, where a code change can update it, not in a workflow setting someone has to remember. Leaving Clean off lets the derived data cache cut build time on every push to the pull request.

The archive workflows run no tests: by the time a change reaches `main`, its pull request has already passed.

### Alternatives

A project without pull requests (most work pushed straight to `main`) can add a test action to Main instead, Required to Pass, so a failing test stops the archive. A team that needs UI tests on many devices adds a scheduled workflow for them rather than slowing every pull request.
