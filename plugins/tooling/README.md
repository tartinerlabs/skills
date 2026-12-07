# tooling

Project tooling skills — linting/formatting setup, testing, and documentation sync.

<!-- illustration: a pegboard of neatly hung tools, a spirit level, a ruler, a magnifying glass and a pencil, each in its own outlined spot — the right tools set up and ready. The spirit level is the single cobalt accent; everything else is navy ink on the pale background. -->

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/tooling:setup` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [setup](skills/setup) | Set up the ecosystem's lint/format/git-hooks/secret-scanning toolchain — detects the language (JS/TS, Python, Go) |
| [testing](skills/testing) | Write and run unit/component tests — detects the language and test runner (JS/TS, Python, Go) |
| [update-project](skills/update-project) | Update and maintain AGENTS.md, README.md, agents, skills, and rules to match current project state |

## Examples

Ask your agent in plain words, or name the skill:

- "Set up linting, formatting and git hooks for this project."
- "Write tests for src/cart.ts."
- "Run the tests and fix what fails."
- "Update AGENTS.md and the README to match the code."

## What it runs and sends

- `setup` runs the project's package manager to install the linter, formatter, git hook manager and secret scanner, which downloads them from the package registry, and writes their config files.
- `testing` writes test files and runs the project's test command.
- `update-project` reads `git log` and `git diff` and edits documentation files such as `AGENTS.md` and `README.md`.

## Installation

**Claude Code**

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install tooling@tartinerlabs
```

**Codex and Cursor:** open this repository in the app and install `tooling` from the repo marketplace.

**OpenCode** (v2):

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/tooling'
```

**skills.sh**, one skill at a time:

```bash
pnpm dlx skills add tartinerlabs/skills/setup
```

The [root README](../../README.md#installation) has the details for every channel.

## Troubleshooting

- **A skill doesn't show up.** Check that the plugin is installed and enabled (`claude plugin list` in Claude Code), then start a new session.
- **`setup` picked the wrong tools.** The stack is opinionated: tell it what the project already uses, and it keeps that.
- **Tests don't run.** Check that the test runner is installed and that the project's test command works on its own.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The plugin collects no data and has no server of its own: no telemetry, no analytics, and nothing stored outside your project. The calls listed under [What it runs and sends](#what-it-runs-and-sends) go to services you already use, under your own login, and those services' privacy policies apply.

## License

MIT
