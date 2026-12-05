# GitHub Branches

The GitHub path for the workflow in `SKILL.md`. Detected by a `github.com` remote; the CLI is `gh`.

## Find the Issue

Search open issues for the work's key terms: `gh issue list --search "<keywords> in:title" --limit 5`.

## Create the Branch

With an issue, `gh issue develop <number> --name <name> --base <base> -c` creates the branch and links it to the issue.

`gh issue develop` creates the branch on the remote from the remote base. When moving work off a base branch, drop `-c` (it would check out the remote base and leave unpushed commits behind), then `git checkout -b <name>` from the current HEAD — the later push fast-forwards the linked remote branch.

Without an issue, create the branch with plain git as `SKILL.md` describes.

## Stacks

When the new branch is based on a branch that has an open unmerged PR, its PR depends on that one but is not linked into a stack automatically. If the `gh stack` extension is installed, `create-pr` links the layers with it; without it they stay plain dependent PRs.
