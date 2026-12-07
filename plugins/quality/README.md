# quality

Code quality skills — refactoring, naming conventions, project structure, internationalisation, AI integration, and SDK environment checks.

<!-- illustration: a hand plane gliding along a short board whose both ends sit inside the frame, the board and its curls of shaving drawn as navy outlines with no cream or wood colour, the shavings falling away to leave a smooth, even surface — tidying code until it reads cleanly. The plane's blade is the single cobalt accent; everything else is navy ink on the pale background. Every object, including any hand, arm, cord, chain or table legs, sits wholly inside the frame with clear empty margin on every side. -->

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/quality:refactor` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [refactor](skills/refactor) | Audit and refactor code for dead code, deep nesting, and design patterns (language-agnostic; TS/JS idiom rules for TS/JS files) |
| [naming-format](skills/naming-format) | Audit and fix filename and export naming conventions for consistency |
| [project-structure](skills/project-structure) | Audit project directory structure for colocation, grouping, and anti-pattern detection |
| [i18n](skills/i18n) | Prepare apps for translation — string catalogs, locale-aware dates, numbers, and units, time zones, and RTL-ready layout (JS/TS, Apple, Android) |
| [ai-integration](skills/ai-integration) | Review and build LLM code so a model swap is a config change — one model registry, gateway routing and fallbacks, validated output, safe tools, cost limits |
| [sdk-config](skills/sdk-config) | Drop `process.env` checks in front of SDKs that resolve their own credentials, handle the failure once, and keep guards where nothing else checks (JS/TS, Python, Go) |

## Examples

Ask your agent in plain words, or name the skill:

- "Refactor src/utils: remove dead code and flatten deep nesting."
- "Audit the file and export naming in this project."
- "Where should this new hook live?"
- "Make the AI code here easy to switch models."
- "Prepare the settings screen for translation."
- "Remove the process.env checks in front of SDKs that read their own keys."

## What it runs and sends

- Reads and edits files in your project, and renames or moves files with `git mv` when you ask for a fix.
- Audits report first and change nothing until you ask for a fix.
- Makes no network calls of its own. `ai-integration` tells the agent to read the current model list from your AI gateway or provider, or to ask you, rather than write a model ID from memory.

## Installation

**Claude Code**

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install quality@tartinerlabs
```

**Codex and Cursor:** open this repository in the app and install `quality` from the repo marketplace.

**OpenCode** (v2):

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/quality'
```

**skills.sh**, one skill at a time:

```bash
pnpm dlx skills add tartinerlabs/skills/refactor
```

The [root README](../../README.md#installation) has the details for every channel.

## Troubleshooting

- **A skill doesn't show up.** Check that the plugin is installed and enabled (`claude plugin list` in Claude Code), then start a new session.
- **The skill reports instead of editing.** `refactor`, `naming-format` and `project-structure` audit by default. Ask them to fix, or pass `fix` as the argument.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The plugin collects no data and has no server of its own: no telemetry, no analytics, and nothing stored outside your project. It makes no network calls of its own.

## License

MIT
