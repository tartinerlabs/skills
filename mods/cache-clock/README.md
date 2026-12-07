# cache-clock

Counts down to the prompt cache going cold.

The mod draws a band above the prompt with the time left before the prompt cache expires and the last request's cache hit rate. It is green, yellow under a minute and red once the cache is cold, when it shows how many tokens the next turn writes again. It counts from the session's last main request; subagents keep their own cache and are left out.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- After a turn, the band reads `🔥 cache 3:42 left · 96% hit`, so you know how long you have to reply while the cache is warm.
- Leave the session for more than five minutes. The band turns red: `🧊 cache cold · next turn re-writes 84.3k`.
- Turn on extended caching and set `ttl` to `1h`. The countdown then starts from an hour.
- On a narrow window the band keeps only the countdown, so the row does not wrap.

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| `ttl` | `5m` | How long the API keeps the cache after its last use. Set `1h` when extended caching is on. |

## What it runs and sends

- Runs no commands and makes no network calls.
- Reads the token counts (cache read, cache write, input and output) of each main request from Claude Code, and keeps the last one in Claude Code's plugin state.
- Redraws the band once a second. It writes no files and blocks nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install cache-clock@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No band in a new session.** The band appears after the first request finishes, once there is a cache to count down.
- **The countdown is wrong.** The mod cannot see the API's cache setting. Set `ttl` to match: `1h` with extended caching, `5m` without.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls.

## License

MIT
