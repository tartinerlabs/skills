# AGENTS.md

This file provides guidance to coding agents (Claude Code, Codex, Cursor, OpenCode and others) when working with code in this repository.

## Project Overview

`@tartinerlabs/skills` (https://github.com/tartinerlabs/skills) is a collection of agent skills distributed to Claude Code, Codex, Cursor, Antigravity, OpenCode, and [skills.sh](https://skills.sh). Each skill is a markdown file with YAML frontmatter following the [Agent Skills spec](https://agentskills.io). The skill markdown is the product; the repo's own code is a TypeScript validator, which Node runs directly. The same marketplace also lists the Claude Code mods in `mods/` (see `mods/AGENTS.md`).

## Commands

```bash
pnpm install                             # pnpm and Node are pinned by devEngines; sets up husky hooks (needs gitleaks installed)
pnpm validate                            # validate every skill, collection, and manifest
pnpm test                                # validator tests (node:test), site data tests (Vitest) and mod tests (claude plugin test)
pnpm --filter @repo/validate-skills test --test-name-pattern "orphaned references"   # single test
pnpm typecheck                           # tsc --noEmit
pnpm lint                                # biome check; `pnpm format` applies fixes
pnpm plugin:validate                     # claude plugin validate on each plugin and mod (needs the Claude Code CLI)
pnpm --filter @repo/web dev              # the skills directory site at http://localhost:3000
pnpm build                               # next build for the site
pnpm check                               # all of the above through Turborepo; CI runs it all but build
```

Behavioural evals live in `plugins/<collection>/evals/` and run full agent sessions on your own Claude usage; each case builds a throwaway git repo. Allow the tools the collection's skills need:

```bash
claude plugin eval plugins/workflow --scaffold --allow-tools Bash
claude plugin eval plugins/security --scaffold --allow-tools Bash Edit Write
```

The repo is a pnpm workspace run by Turborepo (`turbo.json`): `plugins/*`, `mods` (`@repo/mods`), the validator in `packages/validate-skills` (`@repo/validate-skills`), the catalog in `packages/catalog` (`@repo/catalog`) and the directory site in `apps/web` (`@repo/web`) are its packages. The validator's one runtime dependency is `yaml`, for skill frontmatter. The per-collection `package.json` files stay private and dependency-free, since OpenCode's git install packs them. CI (`validate.yml`) runs the `pnpm check` tasks except `build` (Vercel builds the site) as parallel steps, with the stable Claude Code CLI and, once the `TURBO_TEAM` repository variable is set, the Vercel Remote Cache through OIDC. Biome lints and formats TypeScript, JavaScript and JSON; the manifests release-please rewrites, Markdown, YAML and the mod sources (`mods/*/**`) are left out of it. In docs, write `pnpm dlx`, never `pnx`.

`.agents/skills/` holds third-party skills for working on this repo (such as portless), not product skills. They are installed with `pnpm dlx skills add`, pinned in `skills-lock.json` and restored with `pnpm dlx skills install`. Keep the folder and the lock committed together: the lock is also what stops skills.sh from offering them as this repo's own.

## Architecture

### Collections

Skills ship as six themed **collection plugins** under `plugins/<collection>/`: `workflow`, `quality`, `security`, `tooling`, `design`, `business`. Each skill lives at `plugins/<collection>/skills/<name>/SKILL.md`. The `collections` table in `packages/catalog/src/catalog.ts` is the source of truth — every skill must belong to exactly one collection, so a new skill must be added there with the date it was added (see [Adding a skill](#adding-a-skill)). Once installed in Claude Code, skills are invoked as `/<collection>:<skill>`.

`apple-featuring` and `regional-pricing` are App Store business skills parked in `design`; when a third App Store skill arrives, move them to a new collection (a breaking rename — call it out in the release).

### Plugin manifests (hand-maintained, no generator)

Each collection follows the [Agent Plugins spec](https://agent-plugins.org): a root `plugin.json` plus per-channel adapters `.claude-plugin/`, `.cursor-plugin/`, `.antigravity-plugin/`, and `opencode.js` + `package.json` for OpenCode. Codex has no adapter: it reads the root `plugin.json` first, and takes its display name, text, logo and composer icon from `extensions["com.openai"].interface` there. Marketplaces at the repo root (`.claude-plugin/marketplace.json`, `.cursor-plugin/marketplace.json`, and Codex's `.agents/plugins/marketplace.json`, which Codex reads ahead of the Claude one and so keeps the Claude-only mods out) reference each plugin as `./plugins/<name>`.

The root `plugin.json` owns a collection's identity, and `catalog.ts` owns its skill list. Every copy is still written by hand, and `pnpm validate` fails when one differs from its owner: the channel manifests and `package.json` (description, homepage, repository, license, keywords, author name and URL, and version; `name` is the collection's, or `tartinerlabs-<collection>` in `package.json`), the marketplace entries, the `skills.sh.json` grouping, the plugin README's opening line and skills table, the Codex interface (its `websiteURL` is the homepage, and its `longDescription` opens with the description and ends with `Includes N skills: a, b.`), and the root README's skills table. Change the owner first, then copy.

- **No symlinks inside a collection plugin** — Codex silently skips them when copying to its cache; the validator fails on any.
- Root `plugin.json` targets Agent Plugins **1.0.0** with a closed schema (`$schema`, `name`, `version`, `description`, `author`, `homepage`, `repository`, `license`, `keywords`, `extensions`). Codex rejects anything else; don't bump the spec version until Codex supports it.
- Keep every plugin subdirectory-sourced — Claude Code silently drops a plugin sourced at the marketplace root (`source: "./"`) when another plugin exists.
- `plugins/app-store-cli` is not a collection: it is a submodule of `tartinerlabs/app-store-cli`, which owns and checks its manifests. Only the Claude marketplace lists it, as `./plugins/app-store-cli/skills`, and `submoduleSources` in `packages/validate-skills/src/synced-copies.ts` exempts exactly that path from the collections table. To offer a newer release, check out its tag in the submodule and commit the pointer as `chore:`.
- OpenCode installs via `opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/<collection>'` (the ref is required; without one the install fails with an unknown git error). The git install packs the subdirectory like an npm package, so it needs the collection's private, dependency-free `package.json` and copies only real files. `opencode.js` is a plain `{ id, setup }` object using only Node built-ins; it reads each `skills/<name>/SKILL.md` and registers it through `ctx.skill.transform`. IDs `tartinerlabs.<collection>` must stay unique. Reinstalling a branch spec reuses OpenCode's cached copy, so test a new revision with a full commit hash (`#<hash>::path:…`). When a skill loads, OpenCode samples at most 10 of its supporting files, so `SKILL.md` names each `rules/` and `references/` file it needs. Single skills installed through skills.sh load natively from `.agents/skills`, without the plugin.
- skills.sh discovers the skills through the marketplace manifests; the `Skills` CI workflow validates that distribution on push to `main`. Context7 is a documentation source, not a distribution channel (`ctx7 skills install` was deprecated upstream).
- Client-specific components live in the plugin too (e.g. agents under `plugins/security/agents/` and `plugins/design/agents/`). An agent's `skills:` preload lists the plugin's skills by bare name (`accessibility`, not `design:accessibility`): both forms resolve when the agent runs as a subagent. `claude --agent` doesn't preload either form, so test a preload by delegating to the agent and checking `--debug-file` for `Preloaded skill '<name>'`.
- **Claude Code takes precedence**: a change that helps another channel must not regress Claude Code. When plugin copy changes, update every channel intentionally; don't expose Claude-only hooks in Cursor/Codex metadata.

### Directory site

`apps/web` (`@repo/web`) is the skills directory site: Next.js on Vercel with HeroUI, reading the skills from this repo at build time. Its `AGENTS.md` is written by `next dev` and points at the Next.js docs bundled in `node_modules/next/dist/docs/`; read those before writing Next.js code. Like every package, its `turbo.json` and `biome.json` extend the root `"//"`. It deploys as a Vercel project rooted at `apps/web`, configured by `apps/web/vercel.ts`; `apps/web/README.md` covers the environment variables and the one-time dashboard setup.

### Mods

`mods/<name>/` holds Claude Code mods: plugins whose `hooks/hooks.json` loads a TypeScript hooks module. They are Claude-Code-only, so they appear in `.claude-plugin/marketplace.json` alone (as `./mods/<name>`), never in the Cursor or Codex marketplaces, and carry no per-channel adapters. The `collections` table does not cover them. The skill validator checks only that each mod is listed once in the Claude marketplace, the mods package's release-please `extra-files` and the `mods/README.md` table, at the mods version, and that none of them lists a mod that no longer exists. A mod's marketplace description is meant to be shorter than its `plugin.json` one (the site shows them as the summary and the page lead), so it is not compared. `claude plugin validate --strict` and `claude plugin test` cover the rest. `mods/AGENTS.md` has the layout, the desktop-first rule and the testing notes.

### Versions and releases

`.release-please-manifest.json` is the canonical version: `.` for the skill plugins, `mods` for the mods, which release on their own 0.x line with `mods-v<version>` tags. The root package excludes `mods/` and `apps/`, so a mod or site commit never releases the skills. release-please (on push to `main`) maintains a release PR and syncs `plugins/**/plugin.json` and `plugins/<collection>/package.json` via `extra-files` in `release-please-config.json`. Never bump a version by hand.

## Skill Format

```markdown
---
name: skill-name            # must match the directory name
description: ...            # routing key — written for retrieval, not display
license: MIT
compatibility: Requires git # real requirements, max 500 chars
metadata:
  short-description: ...    # what Codex shows in its UI
  title: Make clean commits # plain-language name on the site
  goal: ship-code-safely    # the site's goal group
  audience: developers, team-leads
allowed-tools: Bash(git status *) Read
model: haiku
effort: medium
---
```

- **Portable** fields (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`) come from the spec; the validator requires `name`, `description`, `license`, `compatibility`, and `metadata.short-description`.
- **Site metadata** lives in the spec's string-only `metadata` map, and the validator requires it on every collection skill. `title` is the name the directory site shows, written for non-developers. `goal` is one of `review-a-design`, `launch-an-app`, `run-a-business`, `ship-code-safely`, `keep-code-tidy`. `audience` is a comma-separated list from `developers`, `designers`, `founders`, `product-managers`, `team-leads`. Both lists, and the `collections` table, live in `packages/catalog/src/catalog.ts`, which the validator and the site both import.
- `metadata.illustration` is optional site metadata: the subject of the skill's picture on the site, which is added to the shared illustration style in `apps/web/src/lib/mod-images.ts` when the picture is drawn. Avoid `: ` so it stays a plain YAML string. Mod subjects (the `<!-- illustration: … -->` comments in `mods/README.md`) and collection subjects (`metadata.illustration` in `plugins/<collection>/.claude-plugin/plugin.json`, the Claude manifest only) follow the same rules; a mod subject must not contain `-->`. The house style is a small scene, not a lone icon:
  - Give the main object a setting, such as a desk with a plant, a shelf or the ground, drawn in bold solid navy shapes rather than thin outlines. The setting may run off the edge; the main object stays whole.
  - Say which part is cobalt, ending with "The <object> is the cobalt accent." Cobalt marks one idea and may repeat on a few related shapes, such as bookmark tabs echoing a play button.
  - Leave out what invites writing, digits or extra colours: words, numbers, wood, cardboard, cream paper, flames, glowing light, green plants. Wavy lines stand in for text, and a plant is navy.
  - People appear only when the idea needs them, as plain featureless silhouettes.
  - A draft is reviewed before it is published. One that fails is fixed by editing the subject; the same subject is never drawn again. `apps/web/README.md` covers the pipeline.
- **Claude-Code-only** fields (`model`, `effort`, `context`, `agent`, `arguments`, `argument-hint`, `when_to_use`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `hooks`, `paths`, `shell`, `background`) are ignored elsewhere.
- `model` applies only when the user runs the skill with `/name`; when Claude invokes it automatically, the session keeps its model. `effort` applies for the rest of the turn however the skill is invoked. So skills that may load passively mid-task (such as `ux-psychology`, `deps` and `create-branch`) set **neither** `model` nor `effort`; each skill's frontmatter is the record of which ones do. User-triggered skills keep `model` as a `/name` override: `haiku` for low/medium effort, `sonnet` for high effort (complex audits). In forked skills (`context: fork`), `model` and `effort` apply to the subagent. Judgment-heavy user-triggered agents (`ux-audit`, `visual-audit`, `a11y-audit`) use `opus` with an explicit `effort: medium`.
- `effort` (`low`, `medium`, `high`, `xhigh`, `max`) overrides the session effort.
- `allowed-tools` is spec-optional: Claude Code grants the listed tools while the skill is active; Cursor and Codex ignore it.
- `context: fork` + `agent:` runs a skill as an isolated subagent (used by `refactor`, `security`, `github-actions`, `naming-format`, `project-structure`).
- Grant the minimum `allowed-tools`; prefer specific commands (`Bash(git status *)`) over blanket access.

### `rules/` and `references/`

- Multi-check skills put one standalone file per check in `rules/` (severity, examples, fix), each referenced from a table in `SKILL.md`.
- Polyglot skills use `references/<lang>.md` for progressive disclosure: `SKILL.md` detects the language and loads only the matching file. JS/TS checks stay in `rules/`; other ecosystems go in `references/`. Forge-aware skills do the same with `references/github.md` and `references/gitlab.md`.
- The validator fails on referenced files that don't exist and on orphaned files that nothing references (template placeholders like `references/<lang>.md` are ignored).

### Design principles

- **Language-aware, JS/TS-first**: skills detect, don't assume — read the manifest (`package.json`, `pyproject.toml`, `go.mod`, …) as prose (never `!`-shell-injection, which is Claude-Code-only). No skill assumes React or a single framework.
- **Forge-aware**: workflow skills detect the remote and drive `gh` or `glab`; GitHub-only features (issue types, sub-issues, `gh stack`) are enhancements, not requirements. Secret scanning accepts any scanner (GitLeaks default, TruffleHog and Betterleaks accepted).
- Agnostic does not mean stripping specifics: a skill that is platform-specific by nature (`github-actions`, `apple-featuring`) is legitimate, and a host-guarded note ("In Claude Code, hand off to … when available") is fine where other hosts can safely skip it.
- Skills are generic — never shape a skill around the app or brief that prompted it.
- **Every addition earns its place**: covering everything does not make a skill better; it buries the guidance that matters. Before creating or updating a skill, name what the agent gets wrong without the change; if nothing, leave the skill alone. Prefer tightening or replacing existing guidance to adding more, and cut what no longer helps.
- **House style**: lightweight guides, not procedures. State a preference and its reason, then license the exception. `plugins/tooling/skills/setup/` is the reference (each rule pairs `### Why This Matters` with `### Alternatives`). Hard `STOP` language belongs in only three places: `commit`'s refusal when a scanner reports a leak, `setup`'s block on skills.sh `-a '*'`/`--all`, and `deps`'s release-age gate and ban on resolving audit findings with overrides.
- **`SKILL.md` is the agnostic overview**: detection, routing, the workflow, and the table of rules. Tool-, language-, and forge-specific detail — exact commands, flags, config, templates — goes in `rules/` or `references/<platform>.md`, each linked directly from `SKILL.md`. A hard `STOP` stays in `SKILL.md`, since a supporting file may not be loaded.

## Adding a skill

First check that it [earns its place](#design-principles) and that no existing skill could cover it.

1. Create `plugins/<collection>/skills/<name>/SKILL.md`, with the directory named after `name`. Commit real files, never a symlink.
2. Fill in the frontmatter from [Skill Format](#skill-format), site metadata included. Copy the shape from an existing skill; the validator names any field that is missing.
3. Write the body in the house style. Put one file per check in `rules/` and reference each from `SKILL.md`; orphans fail validation.
4. Add the skill to its collection in `packages/catalog/src/catalog.ts`, with today's date as `added`.
5. List it in every copy of the collection's skill list: the `skills.sh.json` grouping, the collection's README table, the root README table, and the `Includes N skills` sentence in the collection's Codex interface. `pnpm validate` fails until they all match.
6. Commit it as `feat`, and leave versions to release-please.

## Conventions

- Conventional commits, **no scope, header ≤ 50 chars**, enforced by commitlint through the husky `commit-msg` hook; `pre-commit` runs GitLeaks. CI runs TruffleHog (verified results only).
- **Skill markdown is the product**: changes under `plugins/*/skills/**` use `feat`/`fix`/`refactor`, never `docs`. Reserve `docs:` for `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, and similar meta-docs.
- PR and issue titles are natural language, without conventional-commit prefixes.
- GitHub-related skills auto-assign to the current user via `@me` / `get_me`.
- Skills may use both CLI tools (`gh`, `git`) and MCP tools (`mcp__github__*`), depending on the operation.
