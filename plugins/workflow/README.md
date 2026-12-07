# workflow

Git and GitHub workflow skills — commits, branches, pull requests, issues, and CI actions.

<!-- illustration: a short compact conveyor with one gentle bend carrying one plain unmarked sealed parcel from a small workbench to a small plain open hatch, the conveyor, workbench and hatch frame all drawn in navy ink, the whole small group centred with a clear empty margin on every side — work moving from the first change to a reviewed pull request. The parcel is the single cobalt accent; everything else is navy ink on the pale background. -->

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

## Examples

Ask your agent in plain words, or name the skill:

- "Commit my changes."
- "Start a branch for issue 42."
- "Open a pull request for this branch."
- "File a bug: the login page crashes on Safari."
- "Audit the GitHub Actions workflows for unpinned actions."
- "Delete the local branches that are already merged."

## What it runs and sends

- Runs `git` in your repository: status, diff, log, add, commit, branch, fetch and push.
- Runs `gh` (GitHub) or `glab` (GitLab) under your own login to read and create issues, branches and pull or merge requests. `github-actions` calls the GitHub API to look up the commit SHA behind an action's release.
- `commit` scans the staged changes with GitLeaks or TruffleHog, on your machine, before every commit.
- Edits workflow files under `.github/workflows/` when you ask `github-actions` to fix or create them.
- Pushes and creates on GitHub or GitLab only as part of the step you asked for, such as opening a pull request.

## Installation

**Claude Code**

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install workflow@tartinerlabs
```

**Codex and Cursor:** open this repository in the app and install `workflow` from the repo marketplace.

**OpenCode** (v2):

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/workflow'
```

**skills.sh**, one skill at a time:

```bash
pnpm dlx skills add tartinerlabs/skills/clean-branches
```

The [root README](../../README.md#installation) has the details for every channel.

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
