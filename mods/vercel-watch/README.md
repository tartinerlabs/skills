# vercel-watch

Follows the Vercel deployments of a push or a merge above the prompt and tells Claude when one fails.

After a `git push`, a pull request's branch included, or a `gh pr merge`, the mod follows the Vercel deployments of that commit, or of the default branch's new head after a merge. The band above the prompt has one entry per Vercel project, checked every 15 seconds, and a toast comes as each one finishes. When a deployment fails, Claude gets a note with the project, commit, inspector link and deployment id, so it can tell you and read the build logs before changing anything. It works whether Claude runs the command or you run it yourself with `!` in the prompt. It reads the commit statuses Vercel reports to GitHub, so it needs the [GitHub CLI](https://cli.github.com), signed in, and no Vercel login.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- Ask Claude to "push this branch". The band follows each Vercel project's deployment of the pushed commit, a preview or production, and toasts as each finishes:

  ```text
     Deploy   stockfind-web deploying  stockfind-api ready  main, 2m so far   ← band
  Deploy failed: stockfind-web (main)                                         ← toast
  ```

- When a deployment fails, Claude reads a note like this and tells you before it changes anything:

  ```text
  vercel-watch: the Vercel deployment of stockfind-web for commit 1a2b3c4 on main failed.
  Inspector: https://vercel.com/<team>/stockfind-web/<id> (deployment dpl_<id>)
  Tell the user, and read the build logs before changing anything.
  ```

- Run `! gh pr merge 42 --squash` yourself. Once the output says the pull request merged, the band follows the production deployment of the default branch's new head.
- On a pull request's branch in the desktop app, the band sits beside the app's pull request card and adds a toast per project as each preview finishes.

## What it runs and sends

- **git**, on your machine, after a push: `git rev-parse HEAD`, `git rev-parse @{u}` and `git rev-parse --abbrev-ref HEAD`, to check the push reached the remote and to name the branch.
- **gh**, under your own GitHub login, to the GitHub API for the current repository:
  - `gh api repos/{owner}/{repo}` and `gh api repos/{owner}/{repo}/branches/<branch>`, before and after a `gh pr merge`, for the default branch and its head commit.
  - `gh api repos/{owner}/{repo}/commits/<sha>/statuses` every 15 seconds while it follows a commit. It keeps only the statuses written by Vercel's own GitHub app (`vercel[bot]`) and ignores the rest.
- **Claude's context**: when a deployment fails, it adds a note naming the project, commit, branch, inspector link and deployment id, with Vercel's status description quoted as data, cut to 200 characters.
- It watches the Bash commands Claude runs and the `!` commands you run, looking only for `git push` and `gh pr merge`. It blocks nothing, writes no files and calls no Vercel API.
- It stops following after 30 minutes, after 3 minutes when no Vercel status appears, and once every project has finished.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install vercel-watch@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **The band says "waiting for Vercel" and never changes.** The GitHub CLI is missing or not signed in, so the statuses can't be read. Install it from [cli.github.com](https://cli.github.com) and run `gh auth login`. The band clears after 30 minutes.
- **Nothing happens after a push.** The mod follows a push only once the branch's upstream points at the pushed commit, so set one with `git push -u`. A commit that had already finished deploying stays quiet, and a repository Vercel does not deploy through its GitHub app clears after 3 minutes.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It reads the repository, its default branch and its commit statuses from GitHub through `gh`, under your own login, and GitHub's privacy policy applies.

## License

MIT
