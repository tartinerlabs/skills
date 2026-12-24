# resource-watch

Shows which Claude Code session is using each shared simulator, Claude Design project or the Xcode app, so parallel sessions do not clash.

The mod draws a band above the prompt listing the booted Apple simulators and the sessions holding each one, plus any Claude Design project or Xcode app this session holds. When this session reaches for a simulator another session holds, the call is refused once, the other session is asked, and Claude is told to wait for its reply. For a Claude Design project or the Xcode app nothing is refused: the mod toasts, messages the other session and tells Claude who else is using it. It works in the terminal and the desktop app.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- **Above the prompt:** a band such as `Shared  iPhone 18 Pro (iOS 27.2) in this session  Xcode also in the web session`. A clash is marked in amber. Simulators show in an Xcode project, or once the session has used one.
- **A simulator clash:** Claude runs `xcrun simctl install <udid> …` on a simulator the `web` session holds. You see the toast `iPhone 18 Pro is in use by the web session. Asked it and waiting.` The `web` session gets a message asking whether this one can go ahead. Claude waits for the reply, then repeats the call, which runs. Claude is told never to switch to or create another simulator without asking you.
- **Done with it:** after `StopProject` or `DeviceInteractionEndSession`, when the hold runs out, or when the session ends, the holder messages the sessions waiting for it that the simulator is free.
- **Shared Xcode app:** this session switches the scheme while another session is building. You see `the Xcode app is also in use by the web session`, the other session gets a message, and Claude is told who else holds it.

A session takes a simulator when `simctl` or `xcodebuild` names it by UDID or name, or uses `booted` or an Xcode MCP run while only one is booted. Commands that only look, such as `simctl list` or `xcodebuild -showdestinations`, do not count.

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| `hold` | `10` | How many minutes a session keeps a simulator, Claude Design project or the Xcode app after its last tool call on it. A hold also ends with the session. |

## What it runs and sends

- **Commands:** `printenv HOME` and `git ls-files` (to find an Xcode project; outside a git repository it lists the project folder instead) when a session starts. `xcrun simctl list devices booted -j` every 30 seconds while the session is in an Xcode project or holds a simulator, and around each tool call that touches simulators or Xcode.
- **Files outside the project:** each session writes a claim file to `~/.claude/resource-watch/<session id>.json` and reads the others' every 30 seconds. A claim holds the session id, its project folder's name, the simulators (UDID and name), Claude Design project ids and names, and the Xcode app it holds, plus the simulators (by UDID) it is waiting for, with timestamps. When the session ends it clears its claim; the file stays.
- **Messages to other sessions:** through Claude Code, to other sessions on this machine that hold or wait for the same thing. They name this session's project folder and session id, and the simulator, Claude Design project or Xcode app in question.
- **Notes to this session's Claude:** when another session also holds a Claude Design project or the Xcode app, a note naming it is added to the conversation.
- **What it blocks:** the first `simctl`, `xcodebuild` or Xcode MCP call on a simulator another live session holds. Claude is told to wait for the reply first, but the mod does not check for one: the next call on that simulator runs.
- **Network:** none.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install resource-watch@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No simulators in the band.** Simulators show only in an Xcode project or once the session has used one, and need Xcode's command-line tools (`xcrun simctl`). Install Xcode, and run `xcode-select -p` to check the tools are selected. The band reads `no simulator booted` when none is.
- **Another session isn't seen.** Both sessions need the mod installed and must run on the same machine under the same user, as they share `~/.claude/resource-watch/`. A session whose claim has not been updated for two minutes counts as gone.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls; it keeps its claim files in `~/.claude/resource-watch/` and messages only other Claude Code sessions on your machine.

## License

MIT
