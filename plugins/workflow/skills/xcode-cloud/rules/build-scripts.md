---
title: Build scripts
impact: MEDIUM
tags: ci_scripts, secrets, xcconfig, environment-variables, what-to-test
---

**Rule**: Add a custom build script only when the build needs something the workflow settings cannot give it — usually a secret. Write the secret from a **secret** environment variable into a git-ignored xcconfig in `ci_post_clone.sh`, and warn in the build log when it is missing.

Xcode Cloud runs three scripts, by file name, from a `ci_scripts` folder next to the project or workspace: `ci_post_clone.sh`, `ci_pre_xcodebuild.sh` and `ci_post_xcodebuild.sh` (the last runs even when `xcodebuild` fails). Each needs a shebang and the executable bit (`chmod +x`); without them Xcode Cloud runs the file with `zsh`, which can fail the build.

### Incorrect

```sh
#!/bin/sh
# Silent: a build without the token ships without analytics and nobody notices.
if [ -n "${ANALYTICS_TOKEN:-}" ]; then
  printf 'ANALYTICS_TOKEN = %s\n' "$ANALYTICS_TOKEN" > "$(dirname "$0")/../Config/Secrets.xcconfig"
fi
```

### Correct

```sh
#!/bin/sh
# Write the analytics token from the ANALYTICS_TOKEN secret into the git-ignored Secrets.xcconfig,
# which Config/Base.xcconfig includes with #include? "Secrets.xcconfig".
set -eu

# Work from the folder that holds the project or workspace, which need not be the repository root.
cd "$(dirname "$CI_PROJECT_FILE_PATH")"

if [ -z "${ANALYTICS_TOKEN:-}" ]; then
  echo "warning: ANALYTICS_TOKEN is not set; this build sends no analytics"
  exit 0
fi

printf 'ANALYTICS_TOKEN = %s\n' "$ANALYTICS_TOKEN" > Config/Secrets.xcconfig
```

Alongside the script:

- Mark the environment variable **Secret** in the workflow's Environment section, so Xcode Cloud masks it in logs. Never `echo` its value.
- Add the generated file to `.gitignore`, and include it with `#include?` so local builds work without it.
- Resolve paths from the project's folder (`dirname "$CI_PROJECT_FILE_PATH"`), not the repository root (`CI_PRIMARY_REPOSITORY_PATH`). In a monorepo the project sits below the root, and `ci_scripts`, `TestFlight` and the xcconfig files all live beside the project.
- An xcconfig reads `//` as the start of a comment and expands `$(...)`. A value that may contain either (a URL, a base64 key) arrives cut short; check the format in the script and fail with a clear error, or store a hex or plain token.

### What to Test (optional)

Xcode Cloud reads `TestFlight/WhatToTest.<locale>.txt` (for example `WhatToTest.en-US.txt`) next to the project when it uploads a build, and shows it to testers. Without the file, builds arrive with no notes, which suits a small team that knows what changed; add it only when testers need notes on every build.

Generate it in `ci_post_xcodebuild.sh`, for App Store–signed builds only, from the notes the project already keeps rather than from a second file to maintain. When the project keeps its notes in the store listing's What's New, the `release` skill has the script.

### Why This Matters

Every script is code that runs on every action of every workflow, outside Xcode, where a failure is slower to see. Keeping scripts to secrets means the build is otherwise what Xcode builds locally. A secret that silently goes missing produces a build that works but quietly lacks a feature, which testers rarely notice; a warning puts it in the build log.

### Alternatives

Scripts that install tools (Homebrew is available, `sudo` is not), generate the project with XcodeGen or Tuist, or upload artifacts elsewhere are fine when the project needs them. Branch on `CI_WORKFLOW`, `CI_PRODUCT_PLATFORM` or `CI_XCODEBUILD_ACTION` so a script does only what each action needs. Prefer a build setting or a separate build configuration over a script that edits project files, because the setting also works locally.
