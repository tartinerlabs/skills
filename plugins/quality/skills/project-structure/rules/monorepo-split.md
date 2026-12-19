---
title: Monorepo Split
impact: HIGH
tags: monorepo, apps, root, split, migration, docs
---

**Rule**: In a monorepo, put each item in `apps/<app>/` only if it exists because of that app. Anything that describes the product as a whole, is shared between apps, or has to sit at the repo root for tooling to find it stays at the root.

### When to Split

Split a single-app repo into `apps/` when a second app will share code, design or release tooling with it. Having a website elsewhere is not a reason on its own: a site that deploys from its own repo can stay there, and moving it can break hosting or deploy access. Ask before turning a single-app repo into a monorepo.

Monorepo against separate repos, and how the app folders are named (`apps/apple` or `apps/ios`, `apps/web` or `apps/site`), are preferences: LOW, raised only when the repo mixes styles.

### Monorepo Tooling

Prefer Turborepo to run a monorepo's tasks when setting one up. The task runner is a preference, so don't report an existing one as a finding. Turborepo reads the workspace the package manager already defines, runs tasks in dependency order, and caches their results locally and remotely, so CI and local runs skip unchanged work.

Give an app built by another toolchain (an Xcode project, a Gradle app) a small `package.json` whose scripts call its build tool, such as `xcodebuild` or `swiftlint`. Then Turborepo runs it like any other package, and `apps/<app>/` is a real workspace member rather than a folder the tooling cannot see. Turn caching off for tasks whose outputs live outside the package, such as Xcode's DerivedData.

### Sorting Items

| Item | Where | Grade if misplaced | Why |
|------|-------|-------|-----|
| `README`, `LICENSE` | Root | HIGH | The forge shows the root README on the repo page and detects the licence from the root |
| Agent and editor instructions (`AGENTS.md`, `CLAUDE.md`, `.claude/`, `.agents/`) | Root; an app may add its own nested file | HIGH | Agents load the root file from the folder a session starts in. Some frameworks write a per-app file, which stays in the app |
| CI and forge config (`.github/`, `.gitlab-ci.yml`, `CODEOWNERS`) | Root | HIGH | The forge reads them only from the root. CI scripts that a build tool expects next to the project, such as Xcode Cloud's `ci_scripts/`, move with the app |
| Workspace manifests and lockfile | Root | HIGH | The package manager resolves the workspace from them |
| App source, project files, per-app build config | `apps/<app>/` | MEDIUM | Only that app builds or reads them |
| Per-app linter and formatter config | `apps/<app>/` | MEDIUM | It applies to that app's code |
| Per-app release material (store listings, screenshots, review notes, the scripts that make them) | `apps/<app>/` | MEDIUM | Only that app's release uses them |
| Product docs (design, product, privacy) | Root | MEDIUM | They describe the product, even when only one app exists today |
| Brand assets (logo, wordmark) | Root, or a shared package | MEDIUM | Every app and the marketing site use them |
| Changelog | Root while apps release together; `apps/<app>/` once an app has its own release schedule | LOW | It should follow the release schedule |

### Incorrect

Moving a single-app repo into `apps/<app>/` in one go:

```
apps/ios/
├── App/
├── App.xcodeproj
├── README.md        # repo page now has no README
├── CLAUDE.md        # no longer loads at the root
├── DESIGN.md        # product doc filed under one app
└── Brand/           # shared logo filed under one app
```

### Correct

```
README.md
CLAUDE.md
DESIGN.md
Brand/
apps/ios/
├── App/
├── App.xcodeproj
└── AppStore/
apps/web/
```

### Why This Matters

A wholesale move is quick, but it takes shared items along with the code. The forge loses the README and licence, agents stop loading their instructions, and the next app has to reach into another app's folder for the logo. If you sort items one at a time, each one ends up where the next app will look for it.

### After a Move

- Fix relative Markdown links in moved files and in the files that point at them, then check that every link target exists.
- Update scripts, CI steps and config that point at moved files.

### Alternatives

- A doc that is only about one app today can stay at the root until a second app makes the difference clear. Moving it later is cheap.
- A repo in one non-JS language can use that ecosystem's workspace instead (Cargo or Go workspaces, a Gradle multi-project build). If the project already uses Nx or another task runner, keep it rather than adding Turborepo alongside.
- If tooling can be pointed at a nested path (for example, a config option for the instructions file), you can move the file. Keep it at the root when only the default location works.
