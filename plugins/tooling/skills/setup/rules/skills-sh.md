# Agent Skills (skills.sh)

Project-scoped agent skills installed with the [skills.sh](https://skills.sh) CLI. Applies when the project already uses it — detected by `skills-lock.json` at the repo root or a `.agents/skills/` directory — and whenever the user asks to install, restore, or remove skills with it, including a project's first install. Never install skills the user did not ask for.

**Severity:** medium — a gitignored skills directory leaves teammates, CI, and worktrees without the skills the lock file promises.

## Scope

Install to **project scope** — the default, without `-g`:

```bash
<pmx> skills add <owner>/<repo> -a claude-code
```

Name the target agents with `-a` — only the ones the project actually uses (e.g. a `.claude/` or `.cursor/` directory, or the agent the user works in). If that is unclear, ask.

**Never run `skills` with `-a '*'` or `--all`** — on `add` or `remove`. `-a '*'` targets every agent, filling the repo with skill directories for agents nobody runs; `--all` is shorthand for `--skill '*' --agent '*' -y`, so it also selects every skill and skips all confirmation prompts. If a command or a skill's instructions use either, STOP and rewrite it with explicit `-s <skills>` and `-a <agents>`.

Review before installing. A skill is instructions the agent follows with its own tools, so treat an unfamiliar source like any other dependency: list what it ships with `<pmx> skills add <owner>/<repo> -l`, read each SKILL.md you are about to install, and install only the skills you need with `-s <skills>`. Once installed, the content hashes in `skills-lock.json` show if a skill later changes.

If an install would land in global scope instead — the command or a skill's own instructions pass `-g`/`--global`, or point at `~/<agent>/skills/` — ask the user before running it. Global skills load in every project on the machine, are not recorded in `skills-lock.json`, and never reach teammates or CI.

## Layout

| Path | What it is | Commit? |
|------|-----------|---------|
| `skills-lock.json` | Records each installed skill's source and content hash | Yes |
| `.agents/skills/<name>/` | The canonical copy of each skill | Yes |
| `.claude/skills/<name>`, other `<agent>/skills/` | Links (or copies) pointing at `.agents/skills/` | Yes, unless the agent directory is deliberately gitignored |

## Check

1. Confirm `skills-lock.json` and `.agents/skills/` are tracked, not gitignored: `git check-ignore -v skills-lock.json .agents/skills`. If either is ignored, remove that `.gitignore` entry
2. If an agent directory such as `.claude/` is gitignored on purpose, leave it — the restore command below recreates its links
3. Leave installed skill files unedited — every install deletes and recreates a skill's directory, so local edits are wiped. Customise a skill in its source repository, or copy it into a project-owned skill under a new name

## Restore

On a fresh clone, or in CI, restore from the lock file:

```bash
<pmx> skills install
```

Without a source, `skills install` restores every entry in `skills-lock.json` into `.agents/skills/` and links it into the agent directories (`skills experimental_install` is the same command). In CI it fails on a lock mismatch by default; pass `--frozen-lockfile` to enforce that locally too. Outside a JS/TS project, run it with `npx` or `pnpm dlx`.

## Remove

Remove a skill through the CLI, by name, so its lock entry and agent links go with it:

```bash
<pmx> skills remove <skill>
```

Deleting the folder by hand leaves the entry in `skills-lock.json`, and the next restore brings the skill back. Name the skills and agents explicitly — `-a '*'` and `--all` are blocked here too (see Scope).

## Telemetry

The CLI sends anonymous usage telemetry by default. Set `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` in the environment (including CI) to turn it off; mention this to the user rather than deciding for them.

### Why This Matters

The lock file pins *what* is installed, but the skills themselves live in `.agents/skills/`. Committing both means every clone and every worktree loads the same skills with no install step, and the lock's content hashes show when an installed skill drifts from its source.

### Alternatives

Commit only `skills-lock.json`, gitignore the installed directories, and run the restore command in onboarding and CI — smaller diffs, at the cost of an install step everywhere (including each worktree; see `rules/worktreeinclude.md`). Teams that use a single agent may install through that agent's own plugin channel instead; keep whichever the project already uses.
