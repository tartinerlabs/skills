# auto-session-name

Names each session from its first prompt and keeps the name current as the work moves on.

The mod asks Haiku for a 3 to 5 word title from your first prompt and sets it as the session title, so the session is easy to find with `claude -r` or `/resume` after a crash. When the first prompt is short, such as `continue`, it titles the session again on the fourth prompt from the last four. Every eighth prompt it checks the title against the last four prompts and renames the session only when the work has moved to a different task. It runs in the terminal only: the desktop app names its own sessions.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- Start a session with `fix the flaky retry test in the upload worker`. The session is titled `Fix flaky upload retry test`.
- Start with `continue`, then describe the work over the next prompts. On the fourth prompt the session gets a title from those four.
- Move from the upload worker to the billing page partway through. At the next eighth prompt the session is renamed; a small shift in the same work keeps the title.
- Name the session yourself with `claude -n` or `/rename`. The mod stops and leaves the name alone.

## What it runs and sends

- Runs no commands.
- On the first prompt, the fourth (when the first was short) and every eighth, sends up to the last four prompts you typed, each cut to 800 characters, to Claude Haiku, with the current title added on the every-eighth check, through Claude Code's own model access. It skips slash commands and prompts that did not come from you.
- Sets the session title from the reply. It writes no files; the prompt count and title live in Claude Code's plugin state.
- Does nothing when the session is only open in the desktop app. It blocks nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install auto-session-name@tartinerlabs
```

Claude Code only.

Works in: Terminal only.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **Nothing happens in the desktop app.** That is by design: the app names its own sessions. Open the session in a terminal to use the mod.
- **The title stopped changing.** A name set with `-n`, `/rename` or another hook stops the mod for that session. A title request that takes over 5 seconds is skipped and tried again at the next check.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. To write a title it sends up to your last four prompts to Claude Haiku through Claude Code's own connection to Anthropic, under your account, and Anthropic's privacy policy applies.

## License

MIT
