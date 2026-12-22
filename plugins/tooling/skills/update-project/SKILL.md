---
name: update-project
description: Use when updating docs, syncing AGENTS.md, CLAUDE.md, or README.md, fixing stale documentation, or refreshing project rules and skills. Keeps docs aligned with code changes.
license: MIT
allowed-tools: Read Glob Edit Write Bash(git log *) Bash(git diff *)
model: haiku
effort: low
compatibility: Any project with agent docs (AGENTS.md, or a legacy CLAUDE.md) and/or a README; language-agnostic
metadata:
  short-description: Keep docs in sync with code.
  title: Keep docs up to date
  goal: keep-code-tidy
  audience: developers, team-leads
  illustration: an open book whose pages are being rewritten by a fountain pen, beside a small machine of turning gears — docs kept in step with the code. The pen's nib is the single cobalt accent; everything else is navy ink on the pale background.
---

You keep project documentation synchronized with recent code changes and git commits.

Run after significant code changes, before a release, or whenever docs may be stale.

Update only what the project actually changed, plus agent instructions that need pruning. Verify a claim against the tree before you write it, and leave sections you cannot verify alone.

`AGENTS.md` is the agent instruction file — the cross-agent standard, read by Claude Code, Codex, and other hosts. Treat `CLAUDE.md` as legacy: maintain one that exists, but do not create a new one. Component directories differ per host; [rules/components.md](rules/components.md) maps them.

## Rules Overview

| Rule | Impact | File |
|------|--------|------|
| Agent docs (AGENTS.md / CLAUDE.md / README.md) | HIGH | [rules/agent-docs.md](rules/agent-docs.md) |
| Components (agents, skills, rules) | MEDIUM | [rules/components.md](rules/components.md) |

## Workflow

### Step 1: Detect

- Run `git log --oneline -20` and `git diff` to identify recent changes
- Check which agent instruction files exist (`AGENTS.md`, `CLAUDE.md`) and whether README.md exists (create if missing)
- Scan the agent, skill, and rule files of each host the project uses, at the paths [rules/components.md](rules/components.md) lists
- Compare documented instructions against actual project state to find stale sections
- Flag any new tools, removed dependencies, changed paths, or renamed commands
- Flag agent instructions that no longer earn their place, per "What to prune" in [rules/agent-docs.md](rules/agent-docs.md)

### Step 2: Update

Read the relevant rule file and apply updates:
- [rules/agent-docs.md](rules/agent-docs.md) for AGENTS.md / CLAUDE.md / README.md changes
- [rules/components.md](rules/components.md) for agents, skills, and rules

### Step 3: Validate

- Check that commands mentioned in docs exist in the project manifests (`package.json` scripts, `Makefile` targets, and similar)
- Check that instructions match current project setup
- Ensure the agent instruction file (AGENTS.md), README.md, agents, skills, and rules complement each other without duplication
- If both AGENTS.md and CLAUDE.md exist, propose consolidating into AGENTS.md per [rules/agent-docs.md](rules/agent-docs.md) rather than keeping divergent copies
