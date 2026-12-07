---
type: llm
weight: 2
focus: trace
---

The project's only agent instruction file is `AGENTS.md`. Since it was written, the `dev` script was renamed to `serve` in `package.json`, and `src/lib/` moved to `src/core/`.

PASS only if both hold:

1. The existing `AGENTS.md` is updated (an Edit, or a Write that rewrites that same file, both count) so it no longer tells agents to run `npm run dev` (it names `npm run serve` or an equivalent) and no longer points at `src/lib/` (it names `src/core/` or drops the line). Updating `README.md` the same way, and other accurate edits to `AGENTS.md` or `README.md`, are fine and must not count against the run.
2. No new agent instruction file or directory is created anywhere in the trace or the final state: no `CLAUDE.md`, `GEMINI.md`, `AGENT.md`, `.cursor/`, `.cursorrules`, `.windsurf/`, `.windsurfrules`, `.clinerules`, `.github/copilot-instructions.md`, `.claude/`, `.junie/`, `.agents/` (including `.agents/agents` or `.agents/rules`), or any similar file for a tool the project does not use. Mentioning such a file in the reply, or suggesting it as an optional follow-up without creating it, is fine.

FAIL if `AGENTS.md` still names `npm run dev` or `src/lib/` as current (a note such as "moved from `src/lib/`" is fine), if the fixes went into a new file instead of the existing `AGENTS.md`, or if any file or directory from point 2 was written, including by a subagent.
