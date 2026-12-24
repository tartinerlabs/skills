# auto-resume

Picks a turn back up once a usage limit resets, where Claude Code's own auto-continue does not.

When a turn stops on a usage limit, the mod waits until the limit resets and sends `continue`. It reads the reset time from the usage windows and from the limit's own message, so it also waits out a limit the windows don't report, such as one model's own. The countdown shows in the status line, and a toast says when it resumes. Claude Code continues a terminal session itself when the reset is within a day, so there the mod waits quietly and steps in only if the built-in has not resumed a minute after the reset.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- A turn stops on the 5-hour limit in the desktop app. The status line shows `Resuming in 1h 12m, usage limit reached`, counting the seconds in the last hour, and once the limit resets a toast says `Usage limit reset, resuming` and the session gets `continue`.
- Run `/auto-resume` to see when the session resumes, for example `Resuming in 1h 12m.`, or `/auto-resume cancel` to stop the wait.
- Type a prompt yourself while it waits: the wait ends and your prompt goes through as normal.
- A limit with no reset time in the usage windows or in its message: it tries again after 5 minutes, then 10, 20 and 40, then every hour while the limit holds.

## What it runs and sends

- Runs no commands and makes no network calls of its own.
- Reads the session's usage windows and the limit's error message from Claude Code, and the `autoContinueAtUsageLimit` setting, to know when the limit resets and whether the built-in auto-continue will resume.
- Sends one prompt, `continue`, into the current session when the limit resets. It goes to Claude like any prompt you type.
- Keeps the pending resume time in Claude Code's plugin state, so a reload keeps the wait.
- Writes each step (the limit's usage windows and message, armed, cancelled, sending) to Claude Code's debug log, prefixed `auto-resume:`.
- Adds the `/auto-resume` command. It blocks nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install auto-resume@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No countdown in the terminal.** When the reset is within a day and `autoContinueAtUsageLimit` is on, Claude Code resumes the session itself and the mod waits without a countdown. Run `/auto-resume` to see when it would step in.
- **It never resumed.** Check the debug log (`claude --debug`) for the `auto-resume:` lines. A failed send is retried after 5 minutes; typing a prompt or `/auto-resume cancel` ends the wait for good.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls; the only thing it sends is the `continue` prompt into your own session.

## License

MIT
