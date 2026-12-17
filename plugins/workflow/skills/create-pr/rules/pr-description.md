---
title: PR Description Format
impact: MEDIUM
tags: pr, description, concise
---

**Rule**: Concise bullet points summarising key changes. No verbose sections or heading templates.

### Incorrect

```markdown
## Summary
This PR adds user authentication using OAuth2...

## Changes
- Added login endpoint
- Added signup endpoint
- Added middleware
- Updated database schema

## Test Plan
- [ ] Test login flow
- [ ] Test signup flow
```

### Correct

```markdown
- Add OAuth2 login and signup endpoints with session middleware
- Update database schema with users and sessions tables
```

### Guidelines

- Focus on what changed and why
- No test plan, acceptance criteria, or additional sections
- Be direct and specific

### Issue References

When the PR resolves an issue, end the description with a closing keyword line after the bullets, so the forge closes the issue when the PR merges:

```markdown
- Add OAuth2 login and signup endpoints with session middleware
- Update database schema with users and sessions tables

Closes #89
```

The description is the place for it even when a commit already carries the keyword. A squash merge can rewrite the commit message, and the forge lists the PR as the issue's fix only when the keyword is in the description.

Take the issue from the conversation, the branch name (`feature/123-…`) or a commit footer. Never invent a number.

- **Resolves the issue**: a closing keyword. `Fixes` for bugs, `Closes` for features and tasks, `Resolves` for anything else
- **Only related, or a follow-up to a PR**: `Refs #N`, which links without closing anything
- **Targets a branch other than the default** (a release branch, or an upper layer of a stack): keywords close nothing until the change reaches the default branch, so write `Refs #N` and say which PR will close it
- **No issue named anywhere**: no line

Each forge guide gives the exact syntax: one keyword per issue on GitHub ([references/github.md](../references/github.md)), a wider closing pattern on GitLab ([references/gitlab.md](../references/gitlab.md)).
