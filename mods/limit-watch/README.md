# limit-watch

Shows your 5-hour and weekly usage limits above the prompt.

Each limit shows the percentage used and a countdown to its reset. It is green under 60%, yellow up to 80% and red past it. A toast appears once a limit passes 80%, and again at 95%. Any other limit Claude Code reports, such as a gateway spend limit, shows under its own name. It works in the terminal only. In the desktop app the usage card already shows the limits, so the mod draws nothing there and sends no toasts unless a terminal is also attached to the session.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- **Above the prompt:** a band such as `🕔 5h 42% · 2h17m  📅 7d 81% · 3d4h`. The countdowns update each minute. In a narrow terminal the band drops the countdowns and shows the percentages alone.
- **A limit gets close:** a toast such as `7d limit at 81%, resets in 3d4h`. It appears once per limit and level. After the limit resets, the toasts can appear again.
- **A spend limit:** a gateway or organisation spend limit shows as `💳 spend` with its own percentage and reset.

## What it runs and sends

- Reads the usage limits Claude Code already holds for your session: percentage used and reset time for each window.
- Draws the band and shows toasts in Claude Code.
- Runs no commands, makes no network calls, and reads or writes no files.
- Blocks nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install limit-watch@tartinerlabs
```

Claude Code only.

Works in: Terminal only

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **Nothing shows in the desktop app.** That is by design. The app's usage card shows the same limits. Use the terminal to see the band.
- **No band in the terminal.** The band appears only when Claude Code reports usage limits for your account. If it reports none, for example when you sign in with an API key, there is nothing to show. When figures arrive later in the session, the band appears then.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls; it only shows figures Claude Code already has.

## License

MIT
