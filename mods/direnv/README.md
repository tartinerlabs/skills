# direnv

Approves a worktree's `.envrc` for [direnv](https://direnv.net) when it matches the one you already approved in the main checkout.

direnv ties its approval to an `.envrc`'s path as well as its content. Each new worktree is therefore blocked until you run `direnv allow` there, even when its `.envrc` is an exact copy, and commands run without the variables it sets.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Example

Start a session in a new worktree:

```text
Approved this worktree's .envrc for direnv, it matches your main checkout      ← toast
```

## When it approves

It checks when a session starts in a worktree and when Claude moves the session into one with `EnterWorktree`. All of these must hold:

- The worktree has an `.envrc` at its root that direnv has not approved yet
- The main checkout has an `.envrc` at its root, and you have approved it
- The two files are byte-for-byte the same

Anything else stays as it was. An `.envrc` you refused with `direnv deny` is never approved. Worktrees that subagents work in, and an `.envrc` in a subfolder, are left to you.

Only the `.envrc` itself is compared. If yours loads other files from the repository, such as with `source_env` or `dotenv`, the worktree's own versions of them are loaded, as they are when you switch branches in the main checkout.

## What it runs and sends

- **Runs** `direnv status --json` in the worktree and the main checkout, `cmp` on the two files, and `direnv allow` on the worktree's `.envrc` when everything above holds.
- **Writes** nothing itself. `direnv allow` records the approval in direnv's own data folder; `direnv deny` in the worktree takes it back.
- **Sends** nothing, and never prints what an `.envrc` holds.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install direnv@tartinerlabs
```

Claude Code only, on macOS or Linux, with direnv installed. Without direnv it does nothing.

Works in: Terminal and desktop.

## Troubleshooting

- **The worktree is still blocked.** Run `direnv status` in the main checkout: its `.envrc` has to be approved. Then compare the two files. If Git ignores your `.envrc`, it reaches a new worktree only when `.worktreeinclude` lists it.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics.

## License

MIT
