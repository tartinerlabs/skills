# Worktree Include

A `.worktreeinclude` at the repo root lists gitignored files to copy into each new git worktree. In Claude Code, it is read whenever a worktree is created (`--worktree`, the `EnterWorktree` tool, or a subagent with `isolation: worktree`); other hosts ignore the file, so skip this rule where Claude Code is not used.

**Severity:** low — add it only when the project has gitignored files a fresh checkout needs to run.

## Detect

Skip if `.worktreeinclude` already exists. Otherwise list the gitignored files actually present:

```bash
git ls-files --others --ignored --exclude-standard
```

Add a pattern only for files that exist and match the categories below. No matches → skip this rule and say so in the summary.

## Patterns

The file uses `.gitignore` syntax. Only files that match a pattern **and** are gitignored are copied, so tracked files are never duplicated.

Defaults, in any ecosystem:

```gitignore
# Environment
.env
.env.local
.env.*.local

# Claude Code local settings
.claude/settings.local.json
```

Add when the project uses the tool:

| Detected | Pattern | Why |
|----------|---------|-----|
| `.vercel/` gitignored | `.vercel/project.json` | Keeps the worktree linked to the same Vercel project |
| `wrangler.toml` / `wrangler.jsonc` | `.dev.vars` | Wrangler local secrets |
| `.mcp.json` gitignored | `.mcp.json` | Project MCP servers |
| A gitignored credentials file (e.g. `config/dev-credentials.json`) | its exact path | Local credentials the app reads at startup |

Never include:

- Dependency directories (`node_modules/`, `.venv/`, `target/`, `vendor/`) — files are copied, not linked; install them fresh in the worktree instead
- Build output (`.next/`, `dist/`, `build/`) — regenerable, and a stale copy misleads
- Broad globs such as `**/*.json` — they sweep in more secrets and bulk than intended

### Agent skills (skills.sh)

Project-scoped skills installed with skills.sh (`.agents/skills/`, linked into `.claude/skills/` and other agent directories) are meant to be committed alongside `skills-lock.json` (see `rules/skills-sh.md`), so a worktree already has them — add nothing. Only when `.gitignore` covers them, either add the real files:

```gitignore
.agents/skills/
```

or restore them inside the worktree from the committed lock file with `pnpm dlx skills install`, which also recreates the agent links. Name directories explicitly rather than with a leading `**/`, which reaches into a wholly ignored directory only in limited cases.

### Why This Matters

A worktree is a fresh checkout: gitignored files like `.env` are missing, so the app fails to start or tests fail in confusing ways in every isolated session. Listing the handful of local files once fixes that for every worktree. The copies are secrets too — they stay gitignored in the worktree, but keep the list short and exact so nothing unintended travels with them.

### Alternatives

A `post-checkout` git hook can copy or symlink the same files, and `direnv` or a secrets manager (1Password CLI, Doppler, `vercel env pull`) can load environment values without copying files at all. A project already using one of these keeps it — do not add `.worktreeinclude` alongside.
