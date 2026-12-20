<div align="center">

# 🧩 Tartiner Labs Skills

**Agent skills for git workflows, code quality, security, tooling, design, and business**
<br />
for Claude Code, Codex, Cursor, OpenCode, Antigravity, and [skills.sh](https://skills.sh).

[![Release](https://img.shields.io/github/actions/workflow/status/tartinerlabs/skills/release.yml?style=for-the-badge&logo=github&label=release)](https://github.com/tartinerlabs/skills/actions/workflows/release.yml)
[![Validate](https://img.shields.io/github/actions/workflow/status/tartinerlabs/skills/validate.yml?branch=main&style=for-the-badge&logo=github&label=validate)](https://github.com/tartinerlabs/skills/actions/workflows/validate.yml)
[![Version](https://img.shields.io/github/v/release/tartinerlabs/skills?style=for-the-badge)](https://github.com/tartinerlabs/skills/releases)
[![License](https://img.shields.io/github/license/tartinerlabs/skills?style=for-the-badge)](LICENSE)
[![skills.sh](https://skills.sh/b/tartinerlabs/skills?style=for-the-badge)](https://skills.sh/tartinerlabs/skills)

[**Browse the directory →**](https://skills.tartinerlabs.com) &nbsp;·&nbsp; [Skills](#-skills) &nbsp;·&nbsp; [Install](#-installation) &nbsp;·&nbsp; [Contributing](CONTRIBUTING.md)

</div>

---

[![The Tartiner Labs skills directory](./docs/images/homepage.png)](https://skills.tartinerlabs.com)

Language-aware agent skills with first-class JS/TS support. Skills detect your language, commit format, package manager, and git host (GitHub or GitLab) and follow them. Skills with several checks keep each one in its own file under `rules/`, which you can edit, add, or remove independently, and secret scanning is built into `commit`, `security`, and `setup`.

## 📦 Skills

The skills come in collections, each its own plugin. In Claude Code, run them as `/<collection>:<skill>`, or just ask.

| Collection | Skill | What it does | Directory |
| --- | --- | --- | --- |
| 🔀 [**workflow**](https://skills.tartinerlabs.com/plugins/workflow) | [clean-branches](plugins/workflow/skills/clean-branches) | Delete branches that already landed, including squash-merged PRs | [page](https://skills.tartinerlabs.com/skills/clean-branches) |
| | [commit](plugins/workflow/skills/commit) | Clean commits in the repo's convention, with secret scanning | [page](https://skills.tartinerlabs.com/skills/commit) |
| | [create-branch](plugins/workflow/skills/create-branch) | Create a branch with naming validation and issue linking | [page](https://skills.tartinerlabs.com/skills/create-branch) |
| | [create-pr](plugins/workflow/skills/create-pr) | Push and open a GitHub PR or GitLab MR with a structured description | [page](https://skills.tartinerlabs.com/skills/create-pr) |
| | [github-actions](plugins/workflow/skills/github-actions) | Create and audit workflows for SHA pinning, permissions, and caching | [page](https://skills.tartinerlabs.com/skills/github-actions) |
| | [github-issues](plugins/workflow/skills/github-issues) | Create, update, query, and comment on issues | [page](https://skills.tartinerlabs.com/skills/github-issues) |
| | [release](plugins/workflow/skills/release) | Release every version the same way, App Store included | [page](https://skills.tartinerlabs.com/skills/release) |
| | [xcode-cloud](plugins/workflow/skills/xcode-cloud) | Plan simple Xcode Cloud workflows and fix failed builds | [page](https://skills.tartinerlabs.com/skills/xcode-cloud) |
| 🧹 [**quality**](https://skills.tartinerlabs.com/plugins/quality) | [refactor](plugins/quality/skills/refactor) | Find and fix dead code, deep nesting, and design-pattern issues | [page](https://skills.tartinerlabs.com/skills/refactor) |
| | [naming-format](plugins/quality/skills/naming-format) | Audit and fix filename and export naming | [page](https://skills.tartinerlabs.com/skills/naming-format) |
| | [project-structure](plugins/quality/skills/project-structure) | Audit directory structure for colocation and anti-patterns | [page](https://skills.tartinerlabs.com/skills/project-structure) |
| | [i18n](plugins/quality/skills/i18n) | Prepare apps for translation — catalogs, locale formats, time zones, RTL | [page](https://skills.tartinerlabs.com/skills/i18n) |
| | [ai-integration](plugins/quality/skills/ai-integration) | Build and review LLM code that swaps models with one config change | [page](https://skills.tartinerlabs.com/skills/ai-integration) |
| | [sdk-config](plugins/quality/skills/sdk-config) | Drop env checks an SDK already does; keep the ones that matter | [page](https://skills.tartinerlabs.com/skills/sdk-config) |
| 🛡️ [**security**](https://skills.tartinerlabs.com/plugins/security) | [security](plugins/security/skills/security) | Dependency, secret-history and pre-commit hardening audit | [page](https://skills.tartinerlabs.com/skills/security) |
| | [deps](plugins/security/skills/deps) | Harden the dependency supply chain (JS/TS, Python, Go) | [page](https://skills.tartinerlabs.com/skills/deps) |
| 🛠️ [**tooling**](https://skills.tartinerlabs.com/plugins/tooling) | [setup](plugins/tooling/skills/setup) | Set up lint, format, git hooks, and secret scanning (JS/TS, Python, Go) | [page](https://skills.tartinerlabs.com/skills/setup) |
| | [testing](plugins/tooling/skills/testing) | Write and run unit and component tests (JS/TS, Python, Go) | [page](https://skills.tartinerlabs.com/skills/testing) |
| | [update-project](plugins/tooling/skills/update-project) | Keep AGENTS.md, README.md, skills, and rules in step with the project | [page](https://skills.tartinerlabs.com/skills/update-project) |
| 🎨 [**design**](https://skills.tartinerlabs.com/plugins/design) | [ux-psychology](plugins/design/skills/ux-psychology) | Apply or audit UX psychology — Hick, Fitts, cognitive load, Gestalt | [page](https://skills.tartinerlabs.com/skills/ux-psychology) |
| | [visual-design](plugins/design/skills/visual-design) | Pick a visual direction and apply it as tokens, or audit a UI | [page](https://skills.tartinerlabs.com/skills/visual-design) |
| | [logo-design](plugins/design/skills/logo-design) | Design or review a logo as SVG and export its favicons and app icons | [page](https://skills.tartinerlabs.com/skills/logo-design) |
| | [link-previews](plugins/design/skills/link-previews) | Set up or review how a shared link looks: Open Graph tags, the preview image, and video | [page](https://skills.tartinerlabs.com/skills/link-previews) |
| | [video](plugins/design/skills/video) | Make videos in Remotion or HyperFrames: story, pacing, captions, audio, and render checks | [page](https://skills.tartinerlabs.com/skills/video) |
| | [accessibility](plugins/design/skills/accessibility) | Build and audit accessible UI against WCAG 2.2 AA | [page](https://skills.tartinerlabs.com/skills/accessibility) |
| | [apple-featuring](plugins/design/skills/apple-featuring) | Prepare an Apple app for App Store featuring and the Design Awards | [page](https://skills.tartinerlabs.com/skills/apple-featuring) |
| | [regional-pricing](plugins/design/skills/regional-pricing) | Set App Store prices per country and measure the revenue change | [page](https://skills.tartinerlabs.com/skills/regional-pricing) |
| 💼 [**business**](https://skills.tartinerlabs.com/plugins/business) | [monetisation](plugins/business/skills/monetisation) | Choose how a product earns, with the arithmetic and the tests that confirm or stop it | [page](https://skills.tartinerlabs.com/skills/monetisation) |
| | [pricing](plugins/business/skills/pricing) | Set a price, package the plans, and change a price safely | [page](https://skills.tartinerlabs.com/skills/pricing) |
| | [idea-validation](plugins/business/skills/idea-validation) | Check an idea is worth building, with kill criteria set in advance | [page](https://skills.tartinerlabs.com/skills/idea-validation) |
| | [business-report](plugins/business/skills/business-report) | Turn exports from several systems into one sourced, reconciled report | [page](https://skills.tartinerlabs.com/skills/business-report) |
| | [fact-check](plugins/business/skills/fact-check) | Check a draft's numbers and sources before it goes out | [page](https://skills.tartinerlabs.com/skills/fact-check) |
| | [proposal](plugins/business/skills/proposal) | Write or review a client proposal, statement of work, or sponsorship offer | [page](https://skills.tartinerlabs.com/skills/proposal) |

The design skills cover web, Apple platforms, Android, and React Native/Expo. In Claude Code, the `security` plugin adds the [`deps-hardening`](plugins/security/agents/deps-hardening.md) agent and `design` adds the read-only [`ux-audit`](plugins/design/agents/ux-audit.md), [`visual-audit`](plugins/design/agents/visual-audit.md), and [`a11y-audit`](plugins/design/agents/a11y-audit.md) agents for whole-app reviews.

**Also in this marketplace:** the Claude Code [mods](mods/README.md) (`<mod>@tartinerlabs`; [browse them](https://skills.tartinerlabs.com/mods)).

## 🚀 Installation

Every channel except skills.sh installs a whole collection. The [directory site](https://skills.tartinerlabs.com) reads these steps from [`channels.ts`](apps/web/src/lib/channels.ts); change both together.

**[Claude Code](https://code.claude.com/docs/en/discover-plugins)**

```bash
claude plugin marketplace add tartinerlabs/skills

claude plugin install workflow@tartinerlabs
claude plugin install quality@tartinerlabs
claude plugin install security@tartinerlabs
claude plugin install tooling@tartinerlabs
claude plugin install design@tartinerlabs
claude plugin install business@tartinerlabs
```

**[Claude app](https://claude.com/docs/cowork/guide/plugins)** — open **Customize → Plugins**, select **Add marketplace**, enter `tartinerlabs/skills`, and install the collections you want.

**[skills.sh](https://skills.sh)** — one skill at a time; swap `-a claude-code` for the agents you use:

```bash
pnpm dlx skills add tartinerlabs/skills/commit -a claude-code
```

<details>
<summary><strong>Codex, Cursor, OpenCode, and Antigravity</strong></summary>

**[Codex](https://developers.openai.com/codex/plugins/build)** — then start a new session:

```bash
codex plugin marketplace add tartinerlabs/skills

codex plugin add workflow@tartinerlabs
codex plugin add quality@tartinerlabs
codex plugin add security@tartinerlabs
codex plugin add tooling@tartinerlabs
codex plugin add design@tartinerlabs
codex plugin add business@tartinerlabs
```

**[Cursor](https://cursor.com/docs/plugins)** — open **Customize**, choose **From GitHub Repository**, paste `https://github.com/tartinerlabs/skills`, and install the collections you want.

**[OpenCode](https://opencode.ai)** v2 — the `#main` ref is required; swap it for a tag (v2.0.0+) to pin a release. Load a skill with `@<skill>`.

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/workflow'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/quality'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/security'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/tooling'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/design'
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/business'
```

**[Antigravity](https://antigravity.google/docs/plugins)** — installs from a local clone; start a new conversation afterwards:

```bash
git clone https://github.com/tartinerlabs/skills.git

agy plugin install ./skills/plugins/workflow
agy plugin install ./skills/plugins/quality
agy plugin install ./skills/plugins/security
agy plugin install ./skills/plugins/tooling
agy plugin install ./skills/plugins/design
agy plugin install ./skills/plugins/business
```

</details>

### Using Xcode?

Xcode 27 ships Apple's own agent skills for SwiftUI, App Intents, testing, Instruments and more. Export them straight from Xcode into your agent's skills folder, here Claude Code's:

```bash
xcrun agent skills export --output-dir ~/.claude/skills
```

Add `--replace-existing` to refresh them after an Xcode update.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and [AGENTS.md](AGENTS.md) for how the repo is put together. Run `pnpm check` before opening a pull request.

## 📄 License

[MIT](LICENSE) for Tartiner Labs-authored content.
