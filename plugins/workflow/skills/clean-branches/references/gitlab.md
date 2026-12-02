# GitLab

The GitLab path for the gap pass in `rules/merged-detection.md`. Detected by a `gitlab.com` or self-hosted GitLab remote; the CLI is `glab`.

## Is the Branch's MR Merged?

`glab mr list --merged --source-branch <branch>` — a result means the branch's merge request merged, including by squash or rebase.

No result means no merged MR — the MR is open, closed without merging, or never existed. Keep that branch and report it.
