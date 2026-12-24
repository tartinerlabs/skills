# Existing Tooling

What counts as already configured on the JS/TS path. Check these before installing anything, so the skill fills gaps rather than overriding a working setup.

## Signals

- `biome.json` / `biome.jsonc` → Biome already configured
- `.husky/` directory → Husky already configured
- commitlint config listed in `rules/commitlint.md` → commitlint already configured
- `.lintstagedrc*` / `lint-staged` key in `package.json` → lint-staged already configured
- `gitleaks`, `trufflehog` or `betterleaks` in `.husky/pre-commit` → secret scanner already configured
- `gitleaks`, `trufflehog` or `betterleaks` in `.github/workflows/` or `.gitlab-ci.yml` → CI secret scan already configured
- `tsconfig.json` → TypeScript already configured
- `.worktreeinclude` → worktree include already configured
- `skills-lock.json` / `.agents/skills/` → skills.sh in use; run the `rules/skills-sh.md` check
- `.eslintrc*` / `eslint.config.*` → ESLint present (suggest migration to Biome)
- `.prettierrc*` / `prettier.config.*` → Prettier present (suggest migration to Biome)

## What to Do With Them

Skip each tool that is already configured, and list it under "Skipped" in the summary with the signal that matched. ESLint and Prettier are not gaps: a project that chose them deliberately keeps them — suggest the Biome migration, and leave the decision to the user.
