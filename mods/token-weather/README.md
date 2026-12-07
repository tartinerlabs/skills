# token-weather

A live forecast of how full the context window is, drawn above the prompt.

The band shows a weather word for the fill, the percent of the context used, the tokens used out of the window, a sparkline of the last 12 turns and the change since the last turn. It updates after each model request, so it moves during a long turn, and again when each turn ends. In the desktop app, where the composer already shows the fill, the band shows the sparkline and the change alone.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- In a terminal session, after a few turns, the band reads:

  ```text
  ⛅ Cloudy  38% of context  76.4k / 200k   last turns ▁▂▂▃▄▄▅▆  ▲ +4.1k last turn
  ```

- During a turn that reads many files, the change counts from where the turn began, such as `▲ +18.2k this turn`, and the forecast moves from Clear to Storm as the context fills:

  | 🌞 Clear | ⛅ Cloudy | ☔ Showers | ⚡ Storm | 🚨 Compact soon |
  | :-: | :-: | :-: | :-: | :-: |
  | under 25% | under 50% | under 75% | under 90% | 90% and up |

- In the desktop app, once it has two readings (one is taken when the session starts and one as each turn ends), the band reads `context, last turns ▁▂▃▅  ▲ +4.1k last turn`.
- When the context shrinks between turns, the change points down, such as `▼ 120k last turn`, and a turn that adds nothing reads `steady`.

## What it runs and sends

- Reads the context usage Claude Code reports for the session: tokens used, the window size and the percent.
- Keeps the last 12 readings in Claude Code's memory for the session. It writes no files.
- Runs no commands, makes no network calls and blocks nothing. Subagents' turns are not counted.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install token-weather@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **The desktop app shows no band.** The band needs two readings, taken when the session starts and as each turn ends, before it has a change to show. It also hides while a survey sits above the prompt.
- **The terminal band shows only the percent.** The token counts are added only when they fit the window's width, and the sparkline and change only when the whole row fits, so it does not wrap. Widen the terminal to see them.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls, and its readings stay in Claude Code's memory for the session.

## License

MIT
