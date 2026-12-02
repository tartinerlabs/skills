# GitLab Issues

The GitLab path for the issue workflow in `SKILL.md`. Detected by a `gitlab.com` or self-hosted GitLab remote; the CLI is `glab`, addressing the project as group/project.

## Templates

Issue templates live in `.gitlab/issue_templates/`.

## What GitLab Does Not Have

Organisation issue types, issue fields, and sub-issues are GitHub features. Skip the issue-type, issue-field, and parent/child steps of the workflow.

When the user wants child work tracked, a task list in the description stands in for sub-issues — the exception `rules/no-checklists.md` allows.

## Assignment

`@me` is a list filter on GitLab rather than a valid assignee. Resolve the username first with `glab api user --jq .username`, then `glab issue create --assignee <username>`.
