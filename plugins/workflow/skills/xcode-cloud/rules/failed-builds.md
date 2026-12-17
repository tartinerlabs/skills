---
title: Failed builds
impact: MEDIUM
tags: troubleshooting, build-logs, post-actions, signing
---

**Rule**: Find which action failed before guessing why. A build run lists each action — archive, test, and each TestFlight post-action — with its own result, issues and logs. Read that action's logs, then fix the cause in the project or workflow rather than rerunning until it passes.

### Where to look

1. The build report in Xcode (Report navigator → Cloud) or App Store Connect's Xcode Cloud tab, or the build run through an App Store Connect API tool.
2. The failed action. Its issue counts point to errors, warnings and failed tests; when the counts are empty the failure is in signing, export or a script, so open the action's logs.
3. Custom build script output, which appears in the same logs.
4. For a compile error or a failing test, a local run. When Xcode's MCP server is connected, `BuildProject` and `GetBuildLog` (filtered by severity or file) reproduce a compile error, and `RunSomeTests` reruns the failed tests. Find the tools by what they do, since the prefix depends on how the server was registered. A local pass with a cloud failure points at the environment: the Xcode version the workflow selects, `ci_scripts`, or an uncommitted file.

### Common causes

| Symptom | Likely cause |
|---------|-------------|
| The archive succeeds, a TestFlight post-action fails | Export compliance or missing test information for that group, Beta App Review for external testers, or a workflow sending to external testers without Clean ([deployment-preparation.md](deployment-preparation.md)) |
| One platform's archive fails, the other succeeds | Signing or capabilities for that platform: a provisioning profile, an entitlement, or an app record missing the platform |
| Builds fail right after moving the project | The workflow's project or workspace path, or `ci_scripts` no longer next to the project |
| Package resolution fails | `Package.resolved` not committed, or a private package Xcode Cloud has no access to |
| A script step fails at once | The script is not executable or has no shebang, or `set -e` stopped on a command missing in the build environment |
| macOS tests fail to launch the test host | Restricted entitlements on the test host ([tests.md](tests.md)) |

### Why This Matters

Rerunning a failed build spends compute hours and usually fails the same way. Most Xcode Cloud failures that are not compile errors come from signing, distribution or workflow settings, which a rerun cannot change. Naming the failed action first separates "the code is broken" from "the delivery step is broken", and the fix lives in different places.

### Alternatives

A failure that is clearly transient (an Apple service outage, a network timeout while resolving packages) is worth one rerun. If the same build fails twice, stop and read the logs.
