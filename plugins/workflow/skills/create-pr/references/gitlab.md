# GitLab Merge Requests

The GitLab path for step 7 of the workflow in `SKILL.md`. Detected by a `gitlab.com` or self-hosted GitLab remote; the CLI is `glab`.

## Create

`@me` is a list filter on GitLab, not valid for MR creation. Resolve the username first with `glab api user --jq .username`, then `glab mr create --assignee <username> --target-branch <base>` with the base chosen in step 1.

## Closing Pattern

GitLab closes the issues that its closing pattern matches in the MR description once the MR merges into the default branch ([GitLab docs](https://docs.gitlab.com/user/project/issues/managing_issues/#closing-issues-automatically)). The default pattern accepts forms of close, fix, resolve and implement, with or without a colon.

- Same project: `Closes #4`. Another project: `Closes group/project#22`
- One keyword covers a list: `Closes #4, #6` closes both, while `Related to #5` only links
- Self-managed administrators can change the pattern, so stick to `Closes`, `Fixes` or `Resolves`, which the default and most custom patterns match
- GitLab writes `Closes #ID` into a description it generates from an issue-numbered branch; when you pass the description yourself, add the line, and never twice
