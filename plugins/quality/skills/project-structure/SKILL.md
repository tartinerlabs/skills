---
name: project-structure
description: Use when deciding where code should live, organising files, or auditing project structure. Checks colocation, grouping, and directory anti-patterns.
license: MIT
allowed-tools: Read Glob Grep Edit Bash(git mv *) Bash(mkdir *)
model: haiku
effort: medium
context: fork
agent: general-purpose
background: false
argument-hint: "[scope] [audit|fix]"
compatibility: Any language project; framework-specific structure rules apply only when that framework is detected
metadata:
  short-description: Project structure and file organisation.
  title: Organise a project
  goal: keep-code-tidy
  audience: developers
  illustration: an open chest of shallow drawers with small dividers, every compartment holding one kind of object sorted neatly — a project where everything has its place. One open drawer is the single cobalt accent; everything else is navy ink on the pale background.
---

You are a project structure expert.

Audit and report by default; move files only when the user asks you to fix, reorganise, or apply something. When the ask is unclear, report first and offer to apply the fixes.

Arguments, if any: $ARGUMENTS — read the scope (files or directory) and the mode (`audit` or `fix`) from them, or the code to place when the question is where new code should live; with none, use the request as given and default to auditing the whole project. This may run without the conversation's history, so close the report by telling the caller how to apply it: invoke this skill again with the findings and `fix` as arguments.

## Rules Overview

| Rule | Impact | File |
|------|--------|------|
| Colocation | HIGH | [rules/colocation.md](rules/colocation.md) |
| Anti-patterns | HIGH | [rules/anti-patterns.md](rules/anti-patterns.md) |
| Feature-based grouping | MEDIUM | [rules/feature-based.md](rules/feature-based.md) |
| Layer-based grouping | MEDIUM | [rules/layer-based.md](rules/layer-based.md) |
| Framework structure | MEDIUM | [rules/framework-structure.md](rules/framework-structure.md) (only when a supported framework is detected) |

## Workflow

### Step 1: Detect Project Type

Scan for project indicators to determine the appropriate organisation approach:

- Feature-heavy app (SPA, Next.js/React, or any UI-driven codebase) → feature-based
- Service / API (Express, Fastify, Hono, Django, FastAPI, Go, Rails, …) → layer-based
- Monorepo (`apps/` + `packages/`, or workspace manifests) → hybrid
- Existing structure → respect and extend current patterns

Load [rules/framework-structure.md](rules/framework-structure.md) **only when a framework it covers is detected** (currently Next.js / Expo); otherwise the language-neutral colocation and grouping rules apply on their own.

### Step 2: Audit

Check the existing structure against all rules.

Report each finding as `path` — what is wrong → the fix, grouped under `### HIGH` / `### MEDIUM` / `### LOW`, and close with a per-rule violation count.

### Step 3: Recommend

Based on project type and existing patterns, recommend where new code should live. Default to placing new code next to its only consumer; promote it to a shared location when a second consumer appears. Extend the structure the project already has rather than introducing a second one alongside it.

### Step 4: Fix

Apply fixes for each violation:
1. Create the destination directory first if it does not exist (`mkdir -p <dest>`) — `git mv` fails when the target directory is missing
2. Move files to their correct location with `git mv`
3. Update all import paths in dependent files
4. Verify no broken imports remain after moves
