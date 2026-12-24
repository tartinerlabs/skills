# Go Project Setup

Toolchain setup for Go projects — the ecosystem equivalent of the JS/TS `rules/*.md`. Detect what's already configured and install only what's missing. GitLeaks (secret scanning) is cross-ecosystem and wired the same way as elsewhere; the rest is Go-specific.

## Detect Existing Tooling

Before installing anything, scan for existing config:

- `.golangci.yml` / `.golangci.yaml` / `.golangci.toml` → golangci-lint already configured
- `.pre-commit-config.yaml` → pre-commit framework already configured
- `gitleaks`, `trufflehog` or `betterleaks` in `.pre-commit-config.yaml` → secret scanning already wired
- `go.mod` present → module initialised (if missing, `go mod init <module-path>`)

**Skip tools that are already configured.** Report what was skipped at the end.

## Formatting — gofmt / goimports

Go ships canonical formatting; there is no style debate. Use `gofmt` (built in) or `goimports` (also manages imports):

```bash
go install golang.org/x/tools/cmd/goimports@latest
goimports -w .
gofmt -l .        # list files that need formatting
```

> **Not an opinion.** Formatting is the one choice here with no alternative to document: `gofmt` is part of the Go toolchain and its output is canonical. There is no competing formatter and no style config to bikeshed — `goimports` is simply `gofmt` plus import management. Everything below (the linter) is where real choices exist.

## golangci-lint — Linting

The de-facto aggregate linter for Go. Install:

```bash
go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
```

Config in `.golangci.yml`:

```yaml
linters:
  enable:
    - errcheck
    - govet
    - staticcheck
    - ineffassign
    - unused
    - gosimple
run:
  timeout: 3m
```

Commands: `golangci-lint run` (lint), `golangci-lint run --fix`. Also run `go vet ./...` as a baseline.

### Why This Matters

golangci-lint is the de-facto aggregate linter for Go: it runs many individual linters (errcheck, staticcheck, govet, and dozens more) in parallel behind one config and one command, which is why nearly every Go project and CI pipeline standardises on it.

### Alternatives

You can run the underlying linters directly — **staticcheck** alone covers a large share of what matters, and **revive** is a faster, configurable replacement for the older golint. `go vet` ships with the toolchain and is always worth running. If the project already has a linting setup, keep it; golangci-lint is the default because it bundles the common set with the least configuration.

## pre-commit — Git Hooks

Use the cross-language `pre-commit` framework (requires Python) or a plain `.git/hooks/pre-commit` script. `.pre-commit-config.yaml` — secret scanning first, then Go checks:

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2
    hooks:
      - id: gitleaks
  - repo: https://github.com/golangci/golangci-lint
    rev: v1.62.0
    hooks:
      - id: golangci-lint
  - repo: local
    hooks:
      - id: gofmt
        name: gofmt
        entry: gofmt -l -w
        language: system
        types: [go]
```

If the project has no Python (so no `pre-commit` framework), install the same checks as a plain `.git/hooks/pre-commit` shell script instead — run `gitleaks git --staged --redact --verbose` first, then `gofmt`/`golangci-lint`. GitLeaks is the default secret scanner across ecosystems (TruffleHog and Betterleaks are accepted alternatives if the project already uses one — see `rules/secret-scanner.md`) and must be installed on the system (`brew install gitleaks`).

If the project has gitignored local files a worktree needs (`.env` and similar), add a `.worktreeinclude` — see `rules/worktreeinclude.md`.

If the project installs agent skills with skills.sh (`skills-lock.json` or `.agents/skills/`), run the check in `rules/skills-sh.md`.

## Output

Report installed vs skipped tools, then suggest: `golangci-lint run` to verify linting, and a test commit to verify hooks fire.
