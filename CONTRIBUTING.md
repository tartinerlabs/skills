# Contributing

Thanks for your interest in contributing to `@tartinerlabs/skills`! This page gets you set up. [AGENTS.md](AGENTS.md) is the reference for everything else: the commands, the skill format, the plugin layout, commits and releases.

## Getting Started

1. Fork the repository and clone your fork:

   ```sh
   git clone https://github.com/<your-username>/skills.git
   cd skills
   ```

2. Install [GitLeaks](https://github.com/gitleaks/gitleaks) (`brew install gitleaks`), then the dependencies. This also sets up the git hooks: a secret scan on commit and a commit message check. pnpm downloads the pinned Node version itself.

   ```sh
   pnpm install
   ```

3. Before opening a pull request, run everything CI runs, plus the site build. `claude plugin validate` needs the Claude Code CLI.

   ```sh
   pnpm check
   ```

## Making a Change

- **A new skill:** follow [Adding a skill](AGENTS.md#adding-a-skill).
- **Commits:** conventional commits with no scope and a subject of 50 characters at most. Skill markdown is the product, so it takes `feat`, `fix` or `refactor`, never `docs`. See [Conventions](AGENTS.md#conventions).
- **Versions:** never bump them by hand; release-please does it when its release PR is merged.

## Pull Requests

Branch from `main`, and give the pull request a plain-language title with no `feat:` or `fix:` prefix.

## Reporting Issues

Use the issue templates:

- [Bug report](https://github.com/tartinerlabs/skills/issues/new?template=bug_report.md)
- [Feature request](https://github.com/tartinerlabs/skills/issues/new?template=feature_request.md)
