# GitLab Issues

The GitLab path for the issue workflow in `SKILL.md`. Detected by a `gitlab.com` or self-hosted GitLab remote; the CLI is `glab`, addressing the project as group/project.

## Templates

Issue templates live in `.gitlab/issue_templates/`.

## What GitLab Does Not Have

Organisation issue types, issue fields, and sub-issues are GitHub features. Skip the issue-type, issue-field, and parent/child steps of the workflow.

When the user wants child work tracked, a task list in the description stands in for sub-issues — the exception `rules/no-checklists.md` allows.

## Milestones (Epics)

Milestones are the epics here too. A repository that already uses GitLab's own epics (a Premium feature) keeps them, as `SKILL.md` describes.

- List: `glab milestone list --state active`
- Create: `glab milestone create --title "<title>" --description "<one line>"`, adding `--due-date` only when the user gives a date
- Add on creation or update: `glab issue create --milestone "<title>"` or `glab issue update <number> --milestone "<title>"`
- Remove: `glab issue update <number> --milestone ""`
- List an epic's issues: `glab issue list --milestone "<title>" --all`

## Assignment

`@me` is a list filter on GitLab rather than a valid assignee. Resolve the username first with `glab api user --jq .username`, then `glab issue create --assignee <username>`.
