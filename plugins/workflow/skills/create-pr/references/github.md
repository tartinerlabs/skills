# GitHub Pull Requests

The GitHub path for step 7 of the workflow in `SKILL.md`. Detected by a `github.com` remote; the CLI is `gh`.

## Create

`gh pr create --assignee @me` — `@me` resolves to the authenticated user.

## Closing Keywords

GitHub reads `close`, `closes`, `closed`, `fix`, `fixes`, `fixed`, `resolve`, `resolves` and `resolved` in the PR description ([GitHub docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/using-keywords-in-issues-and-pull-requests)). A colon (`Closes: #10`) and uppercase also work.

- Same repository: `Closes #10`. Another repository: `Fixes owner/repo#100`
- Several issues need a keyword each: `Closes #10, closes #12`, not `Closes #10, #12`, which GitHub does not document as closing `#12`
- Keywords act only when the PR targets the default branch; on any other base GitHub ignores them and links nothing
- A PR links at most 10 issues, keyword and manual links together
- GitHub reads keywords in the description and in commit messages, not in PR comments. To unlink an issue, edit the keyword out of the description

## Base Selection and Stacks

Use the base chosen in step 1. If the branch was cut from a non-default branch that itself has an open PR (check the merge base, then `gh pr list --head <parent>`), create with `--base <parent-branch>` — the diff stays scoped to this layer. That makes a plain chain of dependent PRs, which is the default: GitHub does not link them into a stack (public preview) on its own, so `gh stack view` reports the branch is not part of one. Link them only when the user asks for a stack, with the `gh stack` extension below. Stacks are same-repository only.

## The `gh stack` Extension

When the user asks for a stack and the `gh stack` extension is installed (`gh extension list`), use it to link the dependent PRs. Do not install it; without it, say the PRs stay plain dependent PRs. Adopt the existing branches with `gh stack init <branches, bottom to top>` (local only; it creates no PRs), then link them with `gh stack submit --auto --open`. Submit keeps the titles and bodies of existing PRs (it only fixes a base that does not match the stack order); `--auto` skips the interactive editor, and `--open` keeps any PR it creates out of draft. Once a stack exists, defer stack management (navigation, rebase order, merging layers) to the extension rather than retargeting branches manually — GitHub rebases and retargets upper layers itself when a lower one merges.

PRs opened by `gh stack submit` carry auto-generated titles and bodies that will not match the rules. After submitting, rewrite only the PRs that submit just created with `gh pr edit <number> --title "..." --body "..."` following `rules/pr-title.md` and `rules/pr-description.md`, scoping each title and description to that layer's diff (its commits against its base), not the whole stack. Leave pre-existing layers untouched — submit does not regenerate their copy, and it may have been edited in review.
