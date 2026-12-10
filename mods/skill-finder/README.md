# skill-finder

Finds the agent skills that the maintainers of a project's packages publish on [skills.sh](https://skills.sh), and asks you which to install.

The mod looks up the packages a project uses in JavaScript, Python, Go, Rust and Swift, and searches skills.sh for skills under the GitHub owner of each package's own repository. Community skills by anyone else are left out, as are an owner's skills with under 100 installs. When it finds some, it asks you in Claude Code's question dialog, one package at a time, which of the top three skills to install, and installs the ones you pick for Claude Code. **Not now**, or closing the dialog, installs nothing. A project hears of each skill once. Where nobody can answer a dialog, as in a `claude -p` run, Claude gets the skills in a note instead and asks you before installing one. Any `skills add` or `skills install` Claude runs itself goes to you first as a permission prompt, whatever the permission mode.

> **Beta.** Asking in the question dialog is new, and how and when it asks may change.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- Ask Claude to install a package. Once the install succeeds, the mod looks it up in the background:

  ```text
  > add hono to the api
  Install honojs's official skills for hono?                                      ← dialog
  [ ] hono (5.3K installs)   [ ] hono-jsx (1.1K installs)   [ ] Not now
  Skill Finder: installed honojs/skills@hono                                      ← toast
  ```

- Start a session in a project. The mod checks the dependencies already in its manifests, up to 50, and asks you about any official skills it has not offered in this project.
- Ask Claude to install a skill yourself. When Claude runs `pnpm dlx skills add honojs/skills@hono`, Claude Code asks you first, even in auto mode or where an allow rule would let the command run.

It follows these manifests and install commands:

| Ecosystem | Manifests read | Installs it follows | Where the owner comes from |
| --- | --- | --- | --- |
| JavaScript | `package.json`, workspace packages included | `pnpm add`, `npm install <pkg>`, `yarn add`, `bun add` | npm's `repository` field |
| Python | `pyproject.toml`, uv workspace members included, `requirements.txt` | `uv add`, `uv pip install`, `pip install`, `poetry add`, `pdm add`, `pipenv install` | PyPI's source links |
| Go | `go.mod` (direct requirements) | `go get` | the module path, for modules on GitHub |
| Rust | `Cargo.toml`, workspace members included | `cargo add` | crates.io's `repository` field |
| Swift | `Package.swift` | `swift package add-dependency` | the package URL |

## What it runs and sends

- **Reads** the project's manifests and workspace members (`package.json`, `pnpm-workspace.yaml`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, `Package.swift`) and checks each ecosystem's lockfile for changes. Nothing in the project is changed.
- **Package registries**, for the GitHub owner of each package, sending only the package's name:
  - `https://registry.npmjs.org/<package>/latest` for JavaScript
  - `https://pypi.org/pypi/<package>/json` for Python
  - `https://crates.io/api/v1/crates/<crate>` for Rust, with the User-Agent `skill-finder (https://github.com/tartinerlabs/skills)`, which names the mod, never you
  - Go and Swift packages need no lookup: the owner is read from the module path or package URL.
- **The skills CLI**, to search skills.sh: `skills find --owner <owner> <package>`, sending the owner and the package's name. It runs through the project's JavaScript package manager: `pnpm --config.minimum-release-age-strict=true dlx skills`, `npx --yes skills`, `yarn dlx skills` or `bunx skills`. These download the `skills` package from the npm registry. In a project with no JavaScript lockfile it uses the first of `pnpm`, `bun` and `npm` that answers `--version`.
- **The skills CLI, on your pick**: `skills add <owner/repo@skill> -a claude-code -y` for each skill you pick in the dialog, through the same runner. It installs into the project for Claude Code alone.
- **Claude's context**, only where no dialog can be shown: a note listing each package's skills, their install counts and the command to install one on your yes.
- **Writes** its memory to Claude Code's plugin store at `~/.claude/plugins/store/skill-finder_<marketplace>-<id>.json`: each package's lookup result, the skills each project has been told of, and the size and time of the lockfile, or manifest, each project's last scan saw. Projects are keyed by their folder path.
- **Asks** before any `skills add`, `skills install`, `skills a` or `skills i` that Claude runs, through any runner (`npx`, `pnpm dlx`, `bunx` and the rest). It turns an allow into a permission prompt, in auto mode too, and leaves a deny as it is.
- Nothing runs on a timer: lookups run only when a session starts and after Claude installs a package.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install skill-finder@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No skills are ever found.** The skills CLI runs through a JavaScript package manager: install pnpm, Bun or npm. Many packages have no official skills, and skills with under 100 installs are left out.
- **A registry or skills.sh lookup failed.** The scan is not marked done, so the next session tries again. Check your network, then start a new session.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. It sends package names to npm, PyPI and crates.io, and package owners and names to skills.sh through the skills CLI, and those services' privacy policies apply; its memory stays in a file under `~/.claude/plugins/store/`.

## License

MIT
