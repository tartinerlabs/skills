# git-status

Shows the branch, working tree and pull request, and merges the PR with `/merge`.

The mod draws a band above the prompt with the branch and working tree in plain words: commits ahead and behind, staged, changed and new files, a rebase or merge in progress and its conflicts, and stashes. The row is marked only when something needs a look: commits behind or a stopped operation in amber, conflicts in red. In the terminal it adds a row for the branch's open pull request, its checks and whether it can merge, toasts when a run of checks finishes, and adds `/merge`. In the desktop app the band shows the working tree alone, since the app already tracks and merges the pull request.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- On a clean branch the band reads `Branch  main  clean`. After some edits it reads `Branch  feat/x  2 ahead  3 staged, 1 changed, 2 new`.
- A rebase stops on conflicts. A toast says `Rebasing stopped on 2 conflicts` and the band shows `rebasing, 2 conflicts` in red.
- In the terminal, with a pull request open, the band adds `PR  #42  3/5 checks passed, 2 pending  waiting`. When the checks finish a toast says `PR #42 checks passed, ready to /merge`.
- Run `/merge` once every check has passed. It merges the pull request and deletes the branch. On a [gh-stack](https://github.com/github/gh-stack) layer it merges the whole stack.

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| `method` | `merge` | How `/merge` merges the pull request: `merge`, `squash` or `rebase`. |

## What it runs and sends

On the working tree, every 15 seconds and after every tool call, in both the terminal and the app:

- `git --no-optional-locks status --porcelain=v2 --branch`, `rev-parse` and `rev-list --walk-reflogs --count refs/stash`, and checks for git's rebase, merge, cherry-pick, revert and bisect marker files. These run locally. The poll never fetches.

On the pull request, each minute and after every turn, unless the session is only open in the desktop app:

- `gh pr view --json …` for the current branch, and `gh stack view --json` when the branch has an open pull request (it fails harmlessly where the gh-stack extension is not installed). These call the GitHub API under your `gh` login and send the repository and branch.

On `/merge`, in the terminal only and only when you run it:

- `git rev-parse` to check the local branch is at the pull request's head, then `gh pr merge <number> --<method> --delete-branch --match-head-commit <sha>`. This merges on GitHub and deletes the branch on GitHub and locally.
- On a gh-stack layer: `gh pr view` and `git rev-parse --verify` for each layer, `gh stack merge --yes --<method>`, `gh pr view` again to see which layers have merged, and once every layer has, `git checkout <trunk>`, `git pull --ff-only` (which fetches from the remote), `gh api -X DELETE repos/{owner}/{repo}/git/refs/heads/<branch>` and `git branch -D <branch>` for each layer.

It writes no files of its own; the band's state lives in Claude Code's plugin state. It blocks nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install git-status@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No pull request in the band.** The PR part needs the [GitHub CLI](https://cli.github.com), signed in (`gh auth login`), and shows only in the terminal. In the desktop app, use the app's pull request card.
- **`/merge` refuses.** It waits until every check has passed and nothing blocks the merge, and until the local branch is at the pull request's head. Push or pull, then run it again. On a stack, run `gh stack submit` for any layer without a pull request.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. In the terminal it asks GitHub about the current branch's pull request through the GitHub CLI, under your own login, and GitHub's privacy policy applies; `/merge` merges and deletes branches on GitHub only when you run it. The working tree is read locally.

## License

MIT
