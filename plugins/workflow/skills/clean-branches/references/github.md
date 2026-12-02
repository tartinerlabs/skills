# GitHub

The GitHub path for the gap pass in `rules/merged-detection.md`. Detected by a `github.com` remote; the CLI is `gh`.

## Is the Branch's PR Merged?

`gh pr list --state merged --head <branch>` — a result means the branch's PR merged, including by squash or rebase.

No result means no merged PR — the PR is open, closed without merging, or never existed. Keep that branch and report it.
