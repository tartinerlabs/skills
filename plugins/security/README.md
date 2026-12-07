# security

Security skills — OWASP audits, secret scanning, and dependency supply-chain hardening.

<!-- illustration: a stone tower drawn in navy ink on a small round island drawn in navy ink, floating alone in the centre with wide margin all round, ringed by a narrow moat drawn as a thin navy ink ring with no water fill, its drawbridge raised flat against the closed gate, a small cobalt lantern in its one window with no glow or light rays — a project and its supply chain kept safe. The lantern is the single cobalt accent; everything else is navy ink on the pale background. -->

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/security:security` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [security](skills/security) | OWASP Top 10 security audit with secret detection and dependency vulnerability scanning |
| [deps](skills/deps) | Harden the dependency supply chain — detects the ecosystem (JS/TS, Python, Go) for pinning, vulnerability scanning, and CI gates |

## Agents

Claude Code only.

| Agent | Description |
|-------|-------------|
| [deps-hardening](agents/deps-hardening.md) | Autonomous supply-chain hardening: runs the `deps` skill in an isolated worktree and returns a summary naming the worktree path and branch |

## Examples

Ask your agent in plain words, or name the skill:

- "Run a security audit of this repository."
- "Scan the git history for leaked secrets."
- "Check our dependencies for known vulnerabilities."
- "Harden the dependency supply chain."
- "Add zod to the project."

## What it runs and sends

- Scans the working tree and git history with GitLeaks or TruffleHog, on your machine.
- Runs the ecosystem's dependency auditor: `pnpm`, `npm`, `yarn` or `bun audit`, `pip-audit`, `govulncheck` or `cargo audit`. These send the project's dependency list to the package registry or vulnerability database they query.
- `deps` reads package versions from the registry (`pnpm view`, `npm view`) and edits manifests, lockfile settings and CI configuration when hardening.
- The `deps-hardening` agent does the same in a separate git worktree and branch, leaving your checkout untouched.
- Audits report first; files change only when you ask for a fix.

## Installation

**Claude Code**

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install security@tartinerlabs
```

**Codex and Cursor:** open this repository in the app and install `security` from the repo marketplace.

**OpenCode** (v2):

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/security'
```

**skills.sh**, one skill at a time:

```bash
pnpm dlx skills add tartinerlabs/skills/security
```

The [root README](../../README.md#installation) has the details for every channel.

## Troubleshooting

- **A skill doesn't show up.** Check that the plugin is installed and enabled (`claude plugin list` in Claude Code), then start a new session.
- **An auditor is missing.** Install the one for your ecosystem (`pip-audit`, `govulncheck`, `cargo-audit`) or a secret scanner (GitLeaks or TruffleHog), then run the audit again.
- **An install fails on a minimum release age.** The version is newer than the project's release-age gate allows. `deps` installs the newest version that has cleared the gate and tells you when the held-back one clears; it never bypasses the gate.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The plugin collects no data and has no server of its own: no telemetry, no analytics, and nothing stored outside your project. The calls listed under [What it runs and sends](#what-it-runs-and-sends) go to services you already use, under your own login, and those services' privacy policies apply.

## License

MIT
