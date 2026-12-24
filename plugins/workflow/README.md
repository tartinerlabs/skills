# workflow

Git and GitHub workflow skills — commits, branches, pull requests, issues, and CI actions.

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/workflow:clean-branches` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [clean-branches](skills/clean-branches) | Delete local branches that already landed, including squash-merged PRs missed by `git branch --delete-merged` |
| [commit](skills/commit) | Clean git commits with conventional commit detection and secret scanning |
| [create-branch](skills/create-branch) | Create and checkout a branch with naming validation and GitHub/GitLab issue linking |
| [create-pr](skills/create-pr) | Push branch and create a pull/merge request (GitHub or GitLab) with structured description and auto-assignment |
| [github-actions](skills/github-actions) | Create and audit GitHub Actions workflows with SHA pinning, permissions, and caching checks |
| [github-issues](skills/github-issues) | Create, update, query, and comment on issues (GitHub, or GitLab via glab) |
| [release](skills/release) | Release every version the same way: version numbers, release notes, release branches, tags, and App Store submission and rollout |
| [xcode-cloud](skills/xcode-cloud) | Plan simple Xcode Cloud workflows, write `ci_scripts`, and fix failed builds |

## Agents

Claude Code only. Claude hands App Store submissions to this agent on its own; to start it yourself, mention it by its full name, for example `@agent-workflow:app-store-submit get 1.3.0 ready for review`.

| Agent | Description |
|-------|-------------|
| [app-store-submit](agents/app-store-submit.md) | Prepares or carries out an App Store submission with the `release` skill: readiness check, listing, build, App Review, rejections and release. Returns the actions for you to confirm, and changes App Store Connect only for the ones you confirmed. |

## Examples

Ask your agent in plain words, or name the skill:

- "Commit my changes."
- "Start a branch for issue 42."
- "Open a pull request for this branch."
- "File a bug: the login page crashes on Safari."
- "Audit the GitHub Actions workflows for unpinned actions."
- "Delete the local branches that are already merged."
- "Set up Xcode Cloud for this app."
- "Start version 1.3.0." / "Submit 1.3.0 for App Review."

## What it runs and sends

- Runs `git` in your repository: status, diff, log, add, commit, branch, fetch and push.
- Runs `gh` (GitHub) or `glab` (GitLab) under your own login to read and create issues, branches and pull or merge requests. `github-actions` calls the GitHub API to look up the commit SHA behind an action's release.
- `commit` scans the staged changes with GitLeaks, TruffleHog or Betterleaks, on your machine, before every commit. TruffleHog also contacts the provider of each credential it finds, to check whether it is live.
- Edits workflow files under `.github/workflows/` when you ask `github-actions` to fix or create them.
- `xcode-cloud` writes `ci_scripts/`, TestFlight notes and `.gitignore` entries in your repository. Xcode Cloud workflows live in App Store Connect: it lists the settings for you to apply, and changes a workflow through an App Store Connect API tool only after you confirm.
- `release` edits the version, release notes and store listing in your repository. It tags, publishes forge releases, and changes App Store Connect through the `asc` CLI only after you confirm the exact action; the `app-store-submit` agent follows the same rule.
- Pushes and creates on GitHub or GitLab only as part of the step you asked for, such as opening a pull request.

## Installation

In Claude Code:

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install workflow@tartinerlabs
```

For the Claude app, Codex, Cursor, OpenCode, Antigravity and skills.sh, see [Installation](../../README.md#-installation) in the root README.

## Troubleshooting

- **A skill doesn't show up.** Check that the plugin is installed and enabled (`claude plugin list` in Claude Code), then start a new session.
- **`gh` or `glab` commands fail.** Sign in with `gh auth login` or `glab auth login`.
- **`commit` stops on a secret.** Remove it from the staged files, and rotate it if it was ever pushed.
- **`clean-branches` misses a branch.** `--delete-merged` needs git 2.56 or later; squash-merged branches are found through `gh` or `glab`.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The plugin collects no data and has no server of its own: no telemetry, no analytics, and nothing stored outside your project. The calls listed under [What it runs and sends](#what-it-runs-and-sends) go to services you already use, under your own login, and those services' privacy policies apply.

## License

MIT
