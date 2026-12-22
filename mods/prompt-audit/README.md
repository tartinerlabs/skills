# prompt-audit

Asks whether to audit a project's agent instructions when you move to a newer top model, such as a new Opus or Fable, that they haven't been audited on.

Instructions written for one model can misfire on the next. When a session runs on a model this project hasn't been audited on, the mod asks in Claude Code's question dialog whether to run `/doctor prompt-audit`, Claude Code's own audit of `AGENTS.md`, `CLAUDE.md`, rules, skills, commands and subagents. The audit reports proposed edits and changes nothing until you ask Claude to apply them.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- Start a session on a new model:

  ```text
  Now on Opus 5.6. Last audited on Opus 5.5, 2026-12-01.
  Audit this project's agent instructions for this model?      ← dialog
  ( ) Run audit   ( ) Not now   ( ) Skip for this model
  ```

- Switch with `/model` mid-session. The mod asks once the next turn ends.
- Run `/doctor prompt-audit` yourself. The mod records it and doesn't ask for that model.

| Pick | What happens |
| --- | --- |
| **Run audit** | Runs `/doctor prompt-audit`. It is recorded once the audit finishes |
| **Not now**, or closing the dialog | Asks again after a day |
| **Skip for this model** | Doesn't ask again for that model in this project |

By default Haiku and Sonnet are left out: switching to one for a quick task never asks, and an audit run on one isn't recorded. The `lowestModel` option changes where that line sits. Going back to an older version, such as Opus 5.5 after Opus 5.6, doesn't ask either.

The first time the mod sees a project on a top model it only records the model in use, and doesn't ask about it. It stays quiet where nobody can answer a dialog, as in a `claude -p` run, and in projects with no agent instructions.

An audit that is interrupted, fails or is narrowed to a path (`/doctor prompt-audit AGENTS.md`) doesn't count. An audit counts once it finishes, whether or not you apply its edits, and editing your instructions later doesn't bring the question back. The mod can't see audits run before it was installed, while it was off or on another machine: pick **Skip for this model** for those.

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| `lowestModel` | `opus` | The smallest model family to ask on: `haiku`, `sonnet`, `opus` or `fable`. `opus` asks on Opus and Fable; `sonnet` adds Sonnet; `haiku` asks on every model |

## What it runs and sends

- **Reads** the session's model when a session starts and after each turn. When the model has changed, it also reads its own record and checks whether the project has agent instruction files, without opening them.
- **Runs** `/doctor prompt-audit`, only when you pick **Run audit**. The audit is an ordinary Claude turn on your own usage. If it can't be started, the command is put in your prompt box instead.
- **Writes** its record to Claude Code's plugin store at `~/.claude/plugins/store/prompt-audit_<marketplace>-<id>.json`: for each project, the models seen, what became of each and when. Projects are keyed by their `origin` remote, so worktrees and clones share a record, or by their folder when there is none.
- **Sends** nothing. The mod itself makes no model calls and no network requests.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install prompt-audit@tartinerlabs
```

Claude Code only, 2.1.283 or later, where `/doctor prompt-audit` was added.

Works in: Terminal and desktop.

## Troubleshooting

- **It never asks.** It doesn't ask about the model in use when it first saw the project. Check that the mod is installed and enabled (`claude plugin list`), then start a session on a newer Opus or Fable. It never asks on an older version, nor on Haiku or Sonnet unless `lowestModel` is set lower.
- **It doesn't ask on a new model.** `/doctor` has to be available, and the project needs an `AGENTS.md`, a `CLAUDE.md` or something under `.claude/` such as `rules` or `skills`.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. Its record stays in a file under `~/.claude/plugins/store/`.

## License

MIT
