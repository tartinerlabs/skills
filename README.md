# Skills

[![Release](https://img.shields.io/github/actions/workflow/status/tartinerlabs/skills/release.yml?style=for-the-badge&logo=github&label=release)](https://github.com/tartinerlabs/skills/actions/workflows/release.yml)
[![Skills](https://img.shields.io/github/actions/workflow/status/tartinerlabs/skills/skills.yml?style=for-the-badge&logo=github&label=skills)](https://github.com/tartinerlabs/skills/actions/workflows/skills.yml)
[![Version](https://img.shields.io/github/v/release/tartinerlabs/skills?style=for-the-badge)](https://github.com/tartinerlabs/skills/releases)
[![License](https://img.shields.io/github/license/tartinerlabs/skills?style=for-the-badge)](LICENSE)
[![skills.sh](https://skills.sh/b/tartinerlabs/skills?style=for-the-badge)](https://skills.sh/tartinerlabs/skills)

Language-agnostic agent skills for git/GitHub workflows, code quality, and project tooling &mdash; with first-class JS/TS support. Each skill ships with modular, independently editable rules for deep, opinionated guidance.

## Why These Skills

- **Language-aware, JS/TS-first** &mdash; Skills detect the project's language and adapt. The general workflow/audit skills work in any language; the ecosystem tooling (`setup`, `deps`, `testing`) is polyglot &mdash; JS/TS is the best-supported path, with Python and Go covered via per-language `references/`.
- **Modular rules architecture** &mdash; Each skill ships with standalone rule files in `rules/` directories. Rules can be added, removed, or edited independently without touching the main skill logic.
- **Opinionated audit workflows** &mdash; Skills like `security`, `github-actions`, and `refactor` produce structured severity-graded reports, then auto-fix issues.
- **Secret scanning built in** &mdash; The `commit`, `security`, and `setup` skills enforce secret detection as a first-class concern (GitLeaks by default, TruffleHog accepted).
- **Convention-aware** &mdash; Skills detect your project's existing conventions (language, commit format, package manager, project structure, git host) and adapt automatically.

## Skills

The skills ship as five themed collections, each installable as its own plugin (`workflow@tartinerlabs`, `quality@tartinerlabs`, `security@tartinerlabs`, `tooling@tartinerlabs`, `design@tartinerlabs`). Install the collections you need, then invoke skills through your agent's native skill or command interface — e.g. `/workflow:commit` in Claude Code.

### workflow

Git and GitHub workflow skills — commits, branches, pull requests, issues, and CI actions.

| Skill | Description |
|-------|-------------|
| [clean-branches](plugins/workflow/skills/clean-branches) | Delete local branches that already landed, including squash-merged PRs missed by `git branch --delete-merged` |
| [commit](plugins/workflow/skills/commit) | Clean git commits with conventional commit detection and secret scanning |
| [create-branch](plugins/workflow/skills/create-branch) | Create and checkout a branch with naming validation and GitHub/GitLab issue linking |
| [create-pr](plugins/workflow/skills/create-pr) | Push branch and create a pull/merge request (GitHub or GitLab) with structured description and auto-assignment |
| [github-actions](plugins/workflow/skills/github-actions) | Create and audit GitHub Actions workflows with SHA pinning, permissions, and caching checks |
| [github-issues](plugins/workflow/skills/github-issues) | Create, update, query, and comment on issues (GitHub, or GitLab via glab) |

### quality

Code quality skills — refactoring, naming conventions, project structure, and internationalisation.

| Skill | Description |
|-------|-------------|
| [refactor](plugins/quality/skills/refactor) | Audit and refactor code for dead code, deep nesting, and design patterns (language-agnostic; TS/JS idiom rules for TS/JS files) |
| [naming-format](plugins/quality/skills/naming-format) | Audit and fix filename and export naming conventions for consistency |
| [project-structure](plugins/quality/skills/project-structure) | Audit project directory structure for colocation, grouping, and anti-pattern detection |
| [i18n](plugins/quality/skills/i18n) | Prepare apps for translation — string catalogs, locale-aware dates, numbers, and units, time zones, and RTL-ready layout (JS/TS, Apple, Android) |

### security

Security skills — OWASP audits, secret scanning, and dependency supply-chain hardening.

| Skill | Description |
|-------|-------------|
| [security](plugins/security/skills/security) | OWASP Top 10 security audit with secret detection and dependency vulnerability scanning |
| [deps](plugins/security/skills/deps) | Harden the dependency supply chain — detects the ecosystem (JS/TS, Python, Go) for pinning, vulnerability scanning, and CI gates |

### tooling

Project tooling skills — linting/formatting setup, testing, and documentation sync.

| Skill | Description |
|-------|-------------|
| [setup](plugins/tooling/skills/setup) | Set up the ecosystem's lint/format/git-hooks/secret-scanning toolchain — detects the language (JS/TS, Python, Go) |
| [testing](plugins/tooling/skills/testing) | Write and run unit/component tests — detects the language and test runner (JS/TS, Python, Go) |
| [update-project](plugins/tooling/skills/update-project) | Update and maintain AGENTS.md, README.md, agents, skills, and rules to match current project state |

### design

Design skills — UX psychology, visual design, accessibility, Apple featuring readiness, and App Store regional pricing for web, SaaS, and mobile apps.

| Skill | Description |
|-------|-------------|
| [ux-psychology](plugins/design/skills/ux-psychology) | Apply research-backed UX psychology (Hick, Fitts, cognitive load, Gestalt, defaults, reciprocity) while building screens and flows, or audit them on request — detects web/SaaS, Apple platforms, Android, and React Native/Expo |
| [visual-design](plugins/design/skills/visual-design) | Pick a visual direction and apply it as tokens — colour, typography, spacing, surfaces, buttons, icons, and imagery — while building screens, or audit code, screenshots, and mockups on request — for web, Apple platforms, Android, and React Native/Expo |
| [accessibility](plugins/design/skills/accessibility) | Build and audit accessible UI mapped to WCAG 2.2 AA — screen readers, keyboard and focus, contrast, text scaling, reduced motion, targets, forms, and media — for web, Apple platforms, Android, and React Native/Expo |
| [apple-featuring](plugins/design/skills/apple-featuring) | Review an Apple platform app's readiness for App Store featuring and the Apple Design Awards, and plan the featuring nomination in App Store Connect |
| [regional-pricing](plugins/design/skills/regional-pricing) | Set App Store prices country by country from what similar apps charge, with purchasing power as a fallback, and measure whether the change raised revenue |

The `design` plugin also ships three read-only agents in Claude Code: `ux-audit` for whole-app UX reviews, `visual-audit` for whole-app visual design reviews, and `a11y-audit` for whole-app accessibility reviews.

> **Migrating from the `tartinerlabs` plugin?** The original all-in-one `tartinerlabs` plugin has been removed. Uninstall it and install the collection plugins above — the skills are identical, only the namespace changes (e.g. `/tartinerlabs:commit` → `/workflow:commit`).

## Xcode Skills

The separate [`xcode-skills`](xcode-skills) collection contains fifteen skills authored by Apple and exported with `xcrun agent skills export --replace-existing` from Xcode 27.0 (build `27A5218g`). The exported directory is published unchanged; Tartiner Labs maintains only the plugin wrapper and marketplace metadata outside it.

| Skill | Description |
|-------|-------------|
| [adopt-c-bounds-safety](xcode-skills/adopt-c-bounds-safety) | Adopt and debug the C bounds-safety language extension |
| [app-intents-specialist](xcode-skills/app-intents-specialist) | Apply Apple's App Intents best practices |
| [app-intents-whats-new-27](xcode-skills/app-intents-whats-new-27) | Use new App Intents APIs and migration guidance for iOS 26 and 27 |
| [app-resizability](xcode-skills/app-resizability) | Adapt apps to resizable windows and multiple windows |
| [audit-xcode-security-settings](xcode-skills/audit-xcode-security-settings) | Audit and enable security-oriented Xcode build settings |
| [building-document-based-swiftui-applications](xcode-skills/building-document-based-swiftui-applications) | Build and migrate document-based SwiftUI apps with the Document protocol |
| [device-interaction](xcode-skills/device-interaction) | Verify apps on a device or simulator through screenshots and UI interaction |
| [macos-touch-gestures](xcode-skills/macos-touch-gestures) | Add direct touch support to macOS apps with gesture recognizers |
| [modernize-tests](xcode-skills/modernize-tests) | Modernize XCTest and Swift Testing suites |
| [siri-app-integration](xcode-skills/siri-app-integration) | Make an app work with Siri's model through tool intents and generable entities |
| [siri-evaluations](xcode-skills/siri-evaluations) | Write, run, and analyze SiriEvaluations scenarios for an app's App Intents |
| [swiftui-specialist](xcode-skills/swiftui-specialist) | Apply Apple's SwiftUI best practices |
| [swiftui-whats-new-27](xcode-skills/swiftui-whats-new-27) | Use SwiftUI APIs and migration guidance for SDK 27 |
| [uikit-app-modernization](xcode-skills/uikit-app-modernization) | Modernize UIKit apps for multi-window environments |
| [xctrace](xcode-skills/xctrace) | Profile with xctrace, Apple's command-line interface to Instruments |

Install the collection through its native plugin identity:

```bash
# Codex
codex plugin add xcode-skills@tartinerlabs

# Claude Code
claude plugin install xcode-skills@tartinerlabs

# Direct installer
pnpm dlx skills add https://github.com/tartinerlabs/skills/tree/main/xcode-skills
```

In Codex and Claude Code, skills use the `xcode-skills:<skill-name>` namespace. In Cursor, install `xcode-skills` from the `tartinerlabs` marketplace.

The guidance can be read by any compatible agent, but some workflows expect Xcode's agent runtime, including Xcode project tools, device interaction, or subagent support. Those workflows require Xcode or equivalent runtime capabilities.

## Agents

Agents invoke skills autonomously with an isolated worktree. The `deps-hardening` agent ships with the `security` Claude Code plugin. In a checkout of this repository, invoke with `claude agent run <name>`.

| Agent | Description |
|-------|-------------|
| [deps-hardening](plugins/security/agents/deps-hardening.md) | Autonomous supply-chain hardening — runs the deps skill in an isolated worktree and outputs a summary naming the worktree path and branch |

## Installation

Every channel except skills.sh installs a whole collection — installing `workflow` brings in all six of its skills. skills.sh installs one skill at a time. The directory site reads the same steps from [`apps/web/src/lib/channels.ts`](apps/web/src/lib/channels.ts); change both together.

### [Claude App](https://claude.com/docs/cowork/guide/plugins)

No terminal needed. In the Claude desktop app:

1. Open **Customize**, then **Plugins**
2. Select **Add marketplace** and enter `tartinerlabs/skills`
3. Find `workflow`, `quality`, `security`, `tooling`, and/or `design` and select **Install**
4. Start a new chat and ask for what you need — Claude uses a skill when it fits

> Not yet tried on a real client; written from the [Claude plugins docs](https://claude.com/docs/cowork/guide/plugins).

### [Claude Code Plugin](https://code.claude.com/docs/en/discover-plugins)

Add the marketplace, then install the collections you need:

```bash
claude plugin marketplace add tartinerlabs/skills

claude plugin install workflow@tartinerlabs
claude plugin install quality@tartinerlabs
claude plugin install security@tartinerlabs
claude plugin install tooling@tartinerlabs
claude plugin install design@tartinerlabs
```

The same marketplace lists the Claude Code mods in [`mods/`](mods/README.md) — live panes, prompt bands, status line entries, toasts, and tool-call hooks — each installable as `<mod>@tartinerlabs`.

### [Codex Plugin](https://developers.openai.com/codex/plugins/build)

Add the marketplace, then install the collections you need, and start a new Codex session so it loads the skills:

```bash
codex plugin marketplace add tartinerlabs/skills

codex plugin add workflow@tartinerlabs
codex plugin add quality@tartinerlabs
codex plugin add security@tartinerlabs
codex plugin add tooling@tartinerlabs
codex plugin add design@tartinerlabs
```

Codex reads the marketplace from `.agents/plugins/marketplace.json`, then each collection's root [Agent Plugins](https://agent-plugins.org) `plugin.json` with the `.codex-plugin/plugin.json` manifest layered on top. In a checkout of this repository, Codex also offers the collections from the repo marketplace in its plugin directory.

> The commands above are not yet tried on a real client; they follow the [Codex plugin docs](https://developers.openai.com/codex/plugins/build).

### [Cursor Plugin](https://cursor.com/docs/plugins)

Cursor reads the repo marketplace at `.cursor-plugin/marketplace.json` and each collection's `plugins/<collection>/.cursor-plugin/plugin.json`. To install:

1. Open **Customize**, choose **From GitHub Repository**, and paste `https://github.com/tartinerlabs/skills`
2. Find `workflow`, `quality`, `security`, `tooling`, and/or `design`, select **Install**, and choose project or user scope

> These steps are not yet tried on a real client; they follow the [Cursor plugin docs](https://cursor.com/docs/plugins). You can also open this repository in Cursor and install the collections from the repo marketplace.

For a local plugin-directory install, symlink each collection plugin — not the repository root. Cursor loads `plugin.json` from the symlink target, and the plugins live under `plugins/<collection>/`:

```bash
mkdir -p ~/.cursor/plugins/local
ln -s "$(pwd)/plugins/workflow" ~/.cursor/plugins/local/workflow
ln -s "$(pwd)/plugins/quality" ~/.cursor/plugins/local/quality
ln -s "$(pwd)/plugins/security" ~/.cursor/plugins/local/security
ln -s "$(pwd)/plugins/tooling" ~/.cursor/plugins/local/tooling
ln -s "$(pwd)/plugins/design" ~/.cursor/plugins/local/design
```

Claude-specific hooks are intentionally not declared in the Cursor manifests.

### [OpenCode](https://opencode.ai) Plugin

Requires OpenCode v2. Each collection carries a dependency-free OpenCode plugin (`plugins/<collection>/opencode.js` and its `package.json`) that OpenCode installs straight from git:

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/workflow'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/quality'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/security'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/tooling'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/design'
```

OpenCode needs the ref before `::path:` — the form without one fails to install. To pin a release, swap `main` for a tag from v2.0.0 onward, the first release to include these plugins. The plugins register skills only; the `deps-hardening`, `ux-audit`, `visual-audit`, and `a11y-audit` agents are Claude Code-only. Load an installed skill in OpenCode with `@<skill>`, e.g. `@commit`.

### [Antigravity](https://antigravity.google/docs/plugins) Plugin

Each collection carries an Antigravity manifest at `plugins/<collection>/.antigravity-plugin/plugin.json`. The Antigravity CLI installs a plugin from a local directory, so clone the repository and install the collections you need, then start a new conversation so Antigravity loads the skills:

```bash
git clone https://github.com/tartinerlabs/skills.git

agy plugin install ./skills/plugins/workflow
agy plugin install ./skills/plugins/quality
agy plugin install ./skills/plugins/security
agy plugin install ./skills/plugins/tooling
agy plugin install ./skills/plugins/design
```

> Not yet tried on a real client; written from the [Antigravity plugin docs](https://antigravity.google/docs/plugins).

### [Skills](https://skills.sh)

Each command installs for Claude Code (`-a claude-code`); swap in the agents you use, e.g. `-a cursor -a codex`.

Install all skills:

```bash
pnpm dlx skills add tartinerlabs/skills -a claude-code
```

Install a single skill:

```bash
pnpm dlx skills add tartinerlabs/skills/commit -a claude-code
```

Install a subset for specific workflows:

```bash
# Git and GitHub workflow skills only
pnpm dlx skills add tartinerlabs/skills/commit -a claude-code
pnpm dlx skills add tartinerlabs/skills/create-branch -a claude-code
pnpm dlx skills add tartinerlabs/skills/create-pr -a claude-code
pnpm dlx skills add tartinerlabs/skills/clean-branches -a claude-code
pnpm dlx skills add tartinerlabs/skills/github-issues -a claude-code

# Security-focused subset
pnpm dlx skills add tartinerlabs/skills/security -a claude-code
pnpm dlx skills add tartinerlabs/skills/commit -a claude-code
pnpm dlx skills add tartinerlabs/skills/setup -a claude-code
```

A project install writes the skills to `.agents/skills/` and records them in `skills-lock.json`; commit both so every clone and worktree has them. To restore from the lock file on a fresh clone or in CI:

```bash
pnpm dlx skills install
```

### [Context7](https://context7.com)

> **Note:** The Context7 skills channel has been retired — `ctx7 skills install` is deprecated upstream and stops working in the next major `ctx7` release, with no successor command for installing skills from a repository. Context7 remains a documentation source; for these skills, use [skills.sh](#skills) or one of the plugin channels above.

## Plugin Metadata

Plugin manifests are hand-maintained under `plugins/<name>/`, one per channel, with `.release-please-manifest.json` as the shared version source. See [AGENTS.md](AGENTS.md) for the layout and [CONTRIBUTING.md](CONTRIBUTING.md) to contribute.

## Architecture

Skills use a modular rules pattern, with per-language guides loaded on demand. Each skill directory contains:

```
skills/<name>/
  SKILL.md          # Skill definition with frontmatter; detects the language and routes
  rules/            # Independent, editable rule files (universal checks + the JS/TS path)
    some-rule.md    # Severity, examples, fix instructions
  references/       # Per-language guides, loaded only when that language is detected
    python.md       # e.g. the Python path for setup/deps/testing
    go.md           # e.g. the Go path

agents/<name>.md    # Optional Claude Code agents that invoke skills autonomously
```

For the polyglot skills (`setup`, `deps`, `testing`), SKILL.md detects the project's language from its manifest and loads **only** the matching guide — JS/TS lives in the first-class modular `rules/`, and other ecosystems live in `references/<lang>.md`, so a JS project never loads Go content.

This means you can:
- **Customise** a rule's severity or examples without forking the skill
- **Add** project-specific rules by dropping a new `.md` file in `rules/`, or a new language by adding `references/<lang>.md`
- **Remove** rules you disagree with

## License

Tartiner Labs-authored content is licensed under the [MIT License](LICENSE). The `xcode-skills/` collection contains Apple-authored material exported from Xcode and is published with attribution without modification.
