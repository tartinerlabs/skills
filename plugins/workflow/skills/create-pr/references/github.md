# GitHub Pull Requests

The GitHub path for step 7 of the workflow in `SKILL.md`. Detected by a `github.com` remote; the CLI is `gh`.

## Create

`gh pr create --assignee @me` — `@me` resolves to the authenticated user.

## Base Selection and Stacks

Use the base chosen in step 1. If the branch was cut from a non-default branch that itself has an open PR (check the merge base, then `gh pr list --head <parent>`), create with `--base <parent-branch>` — the diff stays scoped to this layer. That makes a plain chain of dependent PRs, which is the default: GitHub does not link them into a stack (public preview) on its own, so `gh stack view` reports the branch is not part of one. Link them only when the user asks for a stack, with the `gh stack` extension below. Stacks are same-repository only.

## The `gh stack` Extension

When the user asks for a stack and the `gh stack` extension is installed (`gh extension list`), use it to link the dependent PRs. Do not install it; without it, say the PRs stay plain dependent PRs. Adopt the existing branches with `gh stack init <branches, bottom to top>` (local only; it creates no PRs), then link them with `gh stack submit --auto --open`. Submit keeps the titles and bodies of existing PRs (it only fixes a base that does not match the stack order); `--auto` skips the interactive editor, and `--open` keeps any PR it creates out of draft. Once a stack exists, defer stack management (navigation, rebase order, merging layers) to the extension rather than retargeting branches manually — GitHub rebases and retargets upper layers itself when a lower one merges.

PRs opened by `gh stack submit` carry auto-generated titles and bodies that will not match the rules. After submitting, rewrite only the PRs that submit just created with `gh pr edit <number> --title "..." --body "..."` following `rules/pr-title.md` and `rules/pr-description.md`, scoping each title and description to that layer's diff (its commits against its base), not the whole stack. Leave pre-existing layers untouched — submit does not regenerate their copy, and it may have been edited in review.
