# GitHub Issues

The GitHub path for the issue workflow in `SKILL.md`. Detected by a `github.com` remote; the CLI is `gh`.

## CLI vs MCP Precedence

Use `gh` for every operation it natively supports — it is the default interface. For operations with **no native CLI subcommand** (currently: issue fields — structured priority/effort/date/custom metadata on issues — and sub-issue reordering), fall back in this order:

1. **GitHub MCP server tools**, if such a server is connected. In Claude Code its tools are typically named `mcp__github__*` (`list_issue_fields`, `issue_read`, `issue_write`), but the name depends on how the server was registered — detect by capability, not exact ID. Never assume the server is available. This skill does not pre-approve any MCP tools — the host prompts for permission, so the user decides whether to allow them.
2. **`gh api`** against the REST API, sending `-H "X-GitHub-Api-Version: 2026-03-10"`:
   - List fields: `gh api orgs/{org}/issue-fields` (needs `read:org`) — returns each field's numeric `id`, `name`, `data_type` (`text`, `number`, `date`, `single_select`, `multi_select`), and `options[].name`
   - Read an issue's values: `gh api repos/{owner}/{repo}/issues/{number}/issue-field-values`
   - Add or update values without touching others: `POST` to the same path with `--input -` and a body of `{"issue_field_values":[{"field_id":1,"value":"High"}]}`. Single-select takes the option **name**, multi-select an array of names, number a number, date `YYYY-MM-DD`
   - `PUT` to the same path replaces **all** field values on the issue — avoid it unless that is the intent
   - Clear one field: `DELETE repos/{owner}/{repo}/issues/{number}/issue-field-values/{field_id}` (404 if the field has no value)
3. **Graceful skip**: complete the rest of the operation, report which fields could not be set, and note that connecting the GitHub MCP server unlocks typed issue-field support.

## Templates

Issue templates live in `.github/ISSUE_TEMPLATE/` or `.github/`.

## Issue Types and Fields

- **Issue types** are organisation-level. Listing them fails for user-owned repos — expected, proceed without.
- **Issue fields** are organisation-level and inherited by repositories. List them via the precedence above (fails for user-owned repos — expected, proceed without). Organisations get four defaults: **Priority** (single-select: Urgent, High, Medium, Low), **Effort** (single-select: High, Medium, Low), **Start date**, and **Target date**. Treat them as likely-present but still discover them at runtime — an organisation may have renamed, removed, or added options.
- Set field values via the precedence above. Values must match the field's declared type (single-select option name, text, number, `YYYY-MM-DD` date).
- Filtering a query by issue-field values uses MCP `field_filters` or the API; there is no native CLI equivalent — degrade gracefully per the precedence above.

## Assignment

Self-assign on creation with `gh issue create --assignee @me` (MCP: look up the authenticated user and include them in assignees).

## Milestones (Epics)

GitHub has no native epic for issues today, so a milestone stands in for one. This is subject to change: if GitHub officially releases an epic feature for issues, this convention will be revisited, and a repository already using it follows it, as `SKILL.md` describes.

`gh` takes a milestone by its **title** and has no milestone subcommand, so creating and listing go through the API.

- List open milestones: `gh api repos/{owner}/{repo}/milestones --jq '.[] | {number, title, open_issues, closed_issues}'`
- Create: `gh api repos/{owner}/{repo}/milestones -f title="<title>" -f description="<one line>"`, adding `-f due_on=<YYYY-MM-DD>T00:00:00Z` only when the user gives a date
- Add on creation or update: `gh issue create --milestone "<title>"` or `gh issue edit <number> --milestone "<title>"`
- Remove: `gh issue edit <number> --remove-milestone`
- List an epic's issues: `gh issue list --milestone "<title>" --state all`

## Sub-Issues

`gh` takes issue numbers or URLs; the MCP tools and REST API address the parent by issue **number** but take the child's numeric `id`.

- Link on creation or update: `gh issue create --parent <number>` or `gh issue edit <number> --parent <number>`
- List: `gh issue view <parent> --json subIssues,subIssuesSummary`
- Add: `gh issue edit <parent> --add-sub-issue <child>[,<child>]`
- Remove: `gh issue edit <parent> --remove-sub-issue <child>`, or `gh issue edit <child> --remove-parent`
- Reorder (no CLI flag): `gh api -X PATCH repos/{owner}/{repo}/issues/{parent_number}/sub_issues/priority` with `sub_issue_id` plus `after_id` or `before_id` — the URL takes the parent's issue number, while those three body fields take issue `id`s, not numbers
