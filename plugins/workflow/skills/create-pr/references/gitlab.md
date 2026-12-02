# GitLab Merge Requests

The GitLab path for step 7 of the workflow in `SKILL.md`. Detected by a `gitlab.com` or self-hosted GitLab remote; the CLI is `glab`.

## Create

`@me` is a list filter on GitLab, not valid for MR creation. Resolve the username first with `glab api user --jq .username`, then `glab mr create --assignee <username> --target-branch <base>` with the base chosen in step 1.
