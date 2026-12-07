# package-manager

Holds Claude to your project's package manager and stops it weakening your supply-chain guards.

When Claude runs a package command with a different manager from the project's, the mod stops the call and gives the exact command to run instead. It reads the manager from the project's lockfile or manifest: npm, pnpm, yarn or bun; pip, uv, poetry, pdm or pipenv; Maven or Gradle. Where the project ships a Maven or Gradle wrapper, Claude must use the wrapper. The mod also stops Claude from loosening the release-age gates, install-script rules and overrides of pnpm, npm, yarn, bun and uv, and from editing lockfiles by hand. Global installs go to you as a permission prompt. It works on Claude's tool calls, and you see it as a blocked call with the reason in the transcript.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- **Wrong manager:** in a pnpm project, Claude runs `npx tsc --noEmit`. The call is stopped with: `this project uses pnpm (pnpm-lock.yaml), not npx. Run pnpm exec tsc --noEmit instead.` A tool the project has installed runs with the manager's `exec`; any other with its `dlx`.
- **Wrapper:** in a Gradle project with `gradlew`, Claude runs `gradle build`. It is told to run the project's `gradlew` with the same arguments instead.
- **Release-age gate:** Claude edits `pnpm-workspace.yaml` to add `react@19.1.0` to `minimumReleaseAgeExclude`, or runs `pnpm audit --fix`. Both are stopped, with the reason and what to do instead.
- **Strict mode:** a `pnpm add`, `install`, `update` or `dlx` must run in strict release-age mode. Unless `pnpm-workspace.yaml` sets it, Claude is told to add `--config.minimum-release-age-strict=true`.
- **Global installs:** `npm i -g typescript` goes to you as a permission prompt, even in auto mode or where a rule would allow it. With `globalManager` set to `pnpm`, it is stopped and Claude is told to run `pnpm --config.minimum-release-age-strict=true add -g typescript`, which then asks you.

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| `fallback` | empty | Managers to hold to in a project with no lockfile, one per ecosystem, comma-separated, like `pnpm, uv`. Empty holds to nothing. |
| `globalManager` | empty | The manager Claude must use for global installs, one per ecosystem, like `pnpm, uv`; `pipx` works for Python tools. A global install with another manager is stopped with the command to run instead. Every global install still asks you first. |

## What it runs and sends

- **Commands:** when Claude runs `git commit`, the mod runs `git rev-parse --show-toplevel`, `git diff --cached --name-only` (or `git diff HEAD --name-only` for `git commit -a`) and `git show` on the changed config files, to check the commit does not weaken a guard. It runs nothing else.
- **Files it reads:** in the project, from the working directory up to the repository root (or up to the filesystem root outside a git repository): `package.json`, `pyproject.toml`, the lockfiles and build files that name a manager, `mvnw` or `gradlew`, `pnpm-workspace.yaml` and `node_modules/.bin`. When Claude edits or writes a package-manager config file, it reads that file first to compare. That can be outside the project, such as `~/.npmrc` or pnpm's global `config.yaml`.
- **Files it writes:** none.
- **What it blocks:** Bash commands that use another manager, skip the wrapper, weaken a guard by flag, environment variable, `config set` or `npm pkg set`, run `pnpm audit --fix`, `pnpm approve-builds` or `bun pm trust`, run a pnpm install, add, update or `dlx` outside strict release-age mode, make a global install with another manager than `globalManager` names, or commit a weakened config. It also blocks Edit and Write calls that weaken a guard in a config file or `package.json`, and any hand edit to a lockfile.
- **What it asks you:** every global install (`npm i -g`, `pnpm add -g`, `yarn global add`, `uv tool install`, `pipx install`, `pip install --user`) goes to a permission prompt.
- **Network:** none.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install package-manager@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **Claude can use any manager in a project.** The mod holds to a manager only when it finds one lockfile or manifest field naming it. With none, or with lockfiles from two managers in one folder, it decides nothing. Remove the stray lockfile, add `packageManager` to `package.json`, or set the `fallback` option.
- **A pnpm command keeps being stopped.** pnpm is not in strict release-age mode. Run the command with `--config.minimum-release-age-strict=true`, or set `minimumReleaseAgeStrict: true` in `pnpm-workspace.yaml` yourself. If no version is old enough yet, pick an older version or wait.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It makes no network calls and stores nothing; it only reads local files and git to decide whether a tool call may run.

## License

MIT
