<div align="center">

# 🧩 Claude Code Mods

**Live panes, prompt bands, status line entries, toasts, and hooks for [Claude Code](https://claude.com/claude-code)**, each shipped as a plugin.

[![CI](https://img.shields.io/github/actions/workflow/status/tartinerlabs/skills/validate.yml?branch=main&style=flat-square&label=ci)](https://github.com/tartinerlabs/skills/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](../LICENSE)

</div>

## 🚀 Install

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install <mod>@tartinerlabs
```

## 🧰 Mods

| | Mod | Works in | Where it shows | In one line |
| :-: | --- | --- | --- | --- |
| ⏸ | [auto-resume](#-auto-resume) | Terminal and desktop | Status line, toast | Picks a turn back up once a usage limit resets, where Claude Code's own auto-continue does not |
| 🏷 | [auto-session-name](#-auto-session-name) | Terminal only | Session title | Names each session from its first prompt and keeps the name current as the work moves on |
| ⏱ | [cache-clock](#-cache-clock) | Terminal and desktop | Band above the prompt | Counts down to the prompt cache going cold |
| 📂 | [direnv](#-direnv) | Terminal and desktop | Toast | Approves a worktree's `.envrc` for direnv when it matches the one you approved in the main checkout |
| 🌿 | [git-status](#-git-status) | Terminal and desktop | Band above the prompt, toasts | Shows the branch, working tree and pull request, and merges the PR with `/merge` |
| 📊 | [limit-watch](#-limit-watch) | Terminal only | Band above the prompt, toasts | Shows the 5-hour and weekly usage limits |
| 📦 | [package-manager](#-package-manager) | Terminal and desktop | Blocked tool calls | Holds Claude to the project's package manager and stops it weakening the supply-chain guards |
| 🔎 | [prompt-audit](#-prompt-audit) | Terminal and desktop | Question dialog | Asks whether to audit a project's agent instructions when you move to a newer top model |
| 📝 | [release-notes](#-release-notes) | Terminal and desktop | Band above the prompt, toast | Drafts App Store release notes for Xcode projects when the version is bumped |
| 📱 | [resource-watch](#-resource-watch) | Terminal and desktop | Band above the prompt, toast | Shows which session is using each simulator, Claude Design project or the Xcode app, and messages the other session on a clash |
| 🧭 | [skill-finder](#-skill-finder) | Terminal and desktop | Question dialog, toast, permission prompt | Finds skills from the maintainers of the packages a project uses, in JavaScript, Python, Go, Rust and Swift, and asks you which to install |
| ▲ | [vercel-watch](#-vercel-watch) | Terminal and desktop | Band above the prompt, toasts, Claude's context | Follows the Vercel deploy of a push, preview or production, or a merge, and tells Claude when one fails |
| ▶️ | [youtube](#️-youtube) | Terminal and desktop | Toast, Claude's context | Hands Claude the transcript, chapters and description of YouTube links in a prompt |

---

### ⏸ auto-resume

<!-- illustration: an hourglass whose last grains are falling, beside a large pause sign that is turning into a play arrow — a paused task picking itself back up once time runs out. The play arrow is the single cobalt accent. -->

When a turn stops on a usage limit, waits until the limit resets and sends `continue`. It reads the reset time from the usage windows and from the limit's own message, so it also waits out a limit the windows don't report, such as one model's own. When neither says, it tries again after 5 minutes, doubling up to an hour while the limit holds. Typing a prompt yourself or running `/auto-resume cancel` stops the wait. Claude Code now continues a terminal session itself when the reset is within a day, so there the mod waits without a countdown and sends `continue` only if the built-in has not resumed a minute after the reset; it stands down as soon as the built-in resumes. The countdown shows for what the built-in leaves alone: a reset more than a day away, `-p` and background sessions, the desktop app, or `autoContinueAtUsageLimit` turned off.

```text
Resuming in 3d 1h, usage limit reached                      ← status line, counting seconds in the last hour
Usage limit reset, resuming                                 ← toast
```

<sub>📁 [`mods/auto-resume`](auto-resume)</sub>

### 🏷 auto-session-name

<!-- illustration: a neat row of closed notebooks, the front one wearing a tied luggage tag with abstract wavy lines instead of words — each piece of work getting its own name. The tag is the single cobalt accent. -->

Names each session from its first prompt using Haiku so it is easy to find with `claude -r` after a crash. When the first prompt is short, such as `continue` or `look at this`, it titles the session again from the last four prompts on the fourth. Every eighth prompt it checks the title against the last four prompts and renames the session only when the work has moved to a different task; small shifts keep the title. Sessions already named with `-n` or `/rename` are left alone, and a rename stops any re-title. Terminal only: in the desktop app it does nothing, as the app names its own sessions.

```text
> fix the flaky retry test in the upload worker
                                    → session titled "Fix flaky upload retry test"
```

<sub>📁 [`mods/auto-session-name`](auto-session-name)</sub>

### ⏱ cache-clock

<!-- illustration: a simple stopwatch whose hand sweeps toward zero, beside a small stack of blocks slowly frosting over with ice crystals — a cache going cold. The stopwatch hand is the single cobalt accent. -->

Draws a countdown above the prompt to when the prompt cache goes cold, with the last request's hit rate. Once cold, it shows how much the next turn re-writes. Set the `ttl` option to `1h` when extended caching is on.

```text
   Cache    3:42 left  96% hit                              ← band
⚠  Cache    0:42 left  96% hit                              ← amber in the last minute
   Cache    cold  next turn re-writes 84.3k tokens
```

<sub>📁 [`mods/cache-clock`](cache-clock)</sub>

### 📂 direnv

<!-- illustration: two identical folders side by side on a desk with a potted navy plant, the first fastened with a round seal and the same seal being stamped onto the second — one approval carried over to an exact copy. The two seals are the cobalt accent. -->

Approves a worktree's `.envrc` for [direnv](https://direnv.net) when a session starts in the worktree or moves into it, but only if the file is byte-for-byte the same as the main checkout's and you have approved that one. direnv ties its approval to the path as well as the content, so without this each new worktree is blocked until you run `direnv allow` there. An `.envrc` that differs, or that you refused with `direnv deny`, is left for you.

```text
Approved this worktree's .envrc for direnv, it matches your main checkout      ← toast
```

<sub>📁 [`mods/direnv`](direnv)</sub>

### 🌿 git-status

<!-- illustration: a slender young tree whose branches split and rejoin like version-control branches, with round nodes along them and a small signpost at its base — seeing where your branch stands. One merging branch and its node are the single cobalt accent. -->

Draws the branch and working tree above the prompt, refreshed after every tool call and every 15 seconds, in plain words grouped by what they are about: commits ahead and behind the upstream as of the last fetch; staged, changed and new files; a rebase, merge, cherry-pick, revert or bisect in progress and its conflicts; and stashes. The row is marked only when something needs a look: commits behind or a stopped operation in amber, conflicts in red. A clean tree reads `clean`. Toasts when an operation stops on conflicts. It never fetches.

Under it, draws the current branch's open pull request with its checks and whether it can merge, refreshed each minute and after every turn. Toasts when a run of checks finishes. `/merge` merges it with `gh` and deletes the branch, but only once every check has passed and nothing blocks it. On a [gh-stack](https://github.com/github/gh-stack) layer the band shows its place in the stack, and `/merge` merges the whole stack with `gh stack merge` once every unmerged layer has passed its checks and has no unpushed commits, then switches to the trunk and deletes every layer's branch, local and remote, once all of them have merged. Set the `method` option to `merge` (default), `squash` or `rebase`. Needs the [GitHub CLI](https://cli.github.com), signed in. In the desktop app the band shows the working tree alone: the app already tracks and merges the pull request, so there are no PR checks, toasts or `/merge`.

```text
   Branch   main  clean                                                      ← band
⚠  Branch   feat/x  2 ahead, 1 behind  3 staged, 1 changed, 2 new  1 stashed
✕  Branch   1a2b3c4  rebasing, 2 conflicts                                   ← stopped mid-rebase
   PR       #42  3/5 checks passed, 2 pending  waiting                       ← with a PR
✕  PR       #42  1 failing: SonarCloud  blocked
   PR       #42  stack 2/3  5/5 checks passed  ready to /merge               ← a gh-stack layer
Rebasing stopped on 2 conflicts                                              ← toast
PR #42 checks passed, ready to /merge                                        ← toast
```

<sub>📁 [`mods/git-status`](git-status)</sub>

### 📊 limit-watch

<!-- illustration: two round gauges side by side, one small and one large, their needles part-way round, on a quiet desk — keeping an eye on a short and a long allowance. The needle of the small gauge is the single cobalt accent. -->

Draws the 5-hour and weekly usage limits above the prompt with live reset countdowns, and marks a window in amber from 80%. Toasts once a window passes 80% and again at 95%. Any other window the API reports, such as a gateway spend limit, shows under its own name. Terminal only: in the desktop app it does nothing, as the usage card shows the limits.

```text
⚠  Limits   5h 42% used, resets in 2h17m  7d 81% used, resets in 3d4h   ← band
7d limit at 81%, resets in 3d4h                             ← toast
```

<sub>📁 [`mods/limit-watch`](limit-watch)</sub>

### 📦 package-manager

<!-- illustration: sealed parcels moving along a short conveyor through a small gate with a padlock, one stray parcel set aside — only the right packages getting through. The padlock is the single cobalt accent. -->

Stops shell commands that use a different package manager from the project's, read from its lockfile or manifest: npm, pnpm, yarn or bun; pip, uv, poetry, pdm or pipenv; Maven or Gradle. The block names the exact command to run instead. A tool the project has installed runs with the manager's `exec`, any other with its `dlx`. Where the project ships a Maven or Gradle wrapper, it holds Claude to the wrapper. The `fallback` option names managers to hold to in a project with no lockfile, like `pnpm, uv`.

```text
package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run `pnpm exec tsc --noEmit` instead.
```

It also guards the supply-chain settings of pnpm, npm, yarn, bun and uv, which are yours to change, not Claude's:

| Guard | What Claude can't do |
| --- | --- |
| Release age | Shorten the wait before new versions install, or let a package skip it: `minimumReleaseAge`, `min-release-age`, `npmMinimalAgeGate`, `exclude-newer` and their exclude lists |
| Strict release age | Run a pnpm install, add, update or `dlx` outside strict mode, where pnpm installs a too-new version anyway and adds it to `minimumReleaseAgeExclude` itself. Unless `pnpm-workspace.yaml` sets `minimumReleaseAge` or `minimumReleaseAgeStrict: true`, the command must pass `--config.minimum-release-age-strict=true` |
| Audit fixes | Run `pnpm audit --fix` in any form: it writes overrides and excludes too-new patches |
| Install scripts | Let a package run its build scripts: `allowBuilds`, `dangerouslyAllowAllBuilds`, `pnpm approve-builds`, `ignore-scripts`, `allowScripts`, `enableScripts`, `trustedDependencies`, `bun pm trust` |
| Overrides | Force a dependency's version: `overrides`, `resolutions`, `pnpm.overrides`, `override-dependencies` |
| Lockfiles | Edit `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lock`, `uv.lock` and the rest by hand |

A global install (`npm i -g`, `pnpm add -g`, `yarn global add`, `uv tool install`, `pipx install`, `pip install --user`) isn't refused: it goes to you as a permission prompt, even where a rule would allow the command, since it changes the machine rather than the project. The `globalManager` option names the manager Claude must use for them, like `pnpm, uv`: a global install with another manager is stopped with the command to run instead (`npm i -g typescript` becomes `pnpm --config.minimum-release-age-strict=true add -g typescript`), and the preferred one still asks you.

The guards apply however the change is made:

- passing a flag, setting a variable, or running `config set` or `npm pkg set`
- editing the config file or `package.json`
- committing a change that weakens a guard. This also catches the exclude pnpm writes itself when its default gate is not strict.

```text
package-manager: this edit adds react@19.1.0 to minimumReleaseAgeExclude. The release-age gate holds new versions back …
```

<sub>📁 [`mods/package-manager`](package-manager)</sub>

### 🔎 prompt-audit

<!-- illustration: a large magnifying glass standing over an open notebook of abstract wavy lines on a desk, a few of the lines crossed out, with a potted navy plant beside it — going back over old instructions to see which still hold. The crossed-out lines and the rim of the magnifying glass are the cobalt accent. -->

Instructions written for one model can misfire on the next. When a session is on a top model, such as a new Opus or Fable, that this project's agent instructions have not been audited on, asks whether to run Claude Code's own `/doctor prompt-audit`, which reports proposed edits and changes nothing until you ask for them. It checks when a session starts and after each turn, comparing the model's name with the last one it saw, and calls no model itself.

The first time it sees a project it only records the model in use. After that it asks once for each new model: **Run audit** starts the audit, **Skip for this model** settles it, and **Not now**, or closing the dialog, leaves it for a day. An audit you start yourself counts too, but one that is interrupted, fails or is narrowed to a path does not. Worktrees and clones of a repository share one record. It never asks on an older version of a model it has seen, nor on Haiku or Sonnet unless the `lowestModel` option is set to `haiku` or `sonnet` (default `opus`). It stays quiet in `claude -p` runs and in projects with no agent instructions.

```text
Now on Opus 5.6. Last audited on Opus 5.5, 2026-12-01.
Audit this project's agent instructions for this model?      ← dialog
( ) Run audit   ( ) Not now   ( ) Skip for this model
```

<sub>📁 [`mods/prompt-audit`](prompt-audit)</sub>

### 📝 release-notes

<!-- illustration: a plain smartphone silhouette with a small pennant flag rising from it, beside a folded paper note covered in abstract wavy lines — a new version shipping with its notes. The pennant is the single cobalt accent. -->

In an Xcode project, draws the app's `MARKETING_VERSION` and build above the prompt with the commits since the last release. When a turn, or anything between sessions, changes the version, Haiku drafts App Store "What's New" notes from those commits and a toast says where they went. With fastlane they go to `fastlane/metadata/<locale>/release_notes.txt` for the `default` locale, else `en-US`, else the first. Without fastlane they become a `## <version>` section in `CHANGELOG.md`, and a section that is already there is left alone. The last release is the newest tag, or the commit that set the previous version when the repository has no tags. The first time it sees a repository it only records the version. `/draft-release-notes` drafts the notes again, replacing what is there.

```text
   Release  2.4.0 (41)  notes drafted  12 commits since v2.3.0                 ← band
Release notes for 2.4.0 drafted in fastlane/metadata/en-US/release_notes.txt   ← toast
```

<sub>📁 [`mods/release-notes`](release-notes)</sub>

### 📱 resource-watch

<!-- illustration: a small reservation board holding three device silhouettes — a phone, a tablet and a laptop — each with a round badge, and two hands reaching for the same phone — sharing devices without clashing. The badge on the contested phone is the single cobalt accent. -->

Shows which Claude Code session is using each shared thing on the machine, so parallel agents do not fight over one. Booted Apple simulators and Claude Design projects are the baseline; the Xcode app sits on top.

- **Simulators**: in an Xcode project, or once the session has used one, every booted simulator with the sessions holding it. A session takes a simulator when `simctl` or `xcodebuild` names it by UDID or name, or uses `booted` or an Xcode MCP run while only one is booted; commands that only look, as `simctl list` or `xcodebuild -showdestinations`, do not count.
- **Claude Design**: a project, on any `claude-design` tool call on it.
- **Xcode app**: on Xcode MCP calls that change its shared state: switching scheme, run destination or test plan, opening or closing a workspace, building, running, testing or stopping.

A hold lasts the `hold` option's minutes (10 by default) after the last call, and ends with the session. Sessions share their holds as files in `~/.claude/resource-watch/`, labelled by their project's folder. A simulator call on one another session holds is refused the first time: the holding session is asked, and the agent is told to wait for its reply, then repeat the call to go ahead, and never to switch to or create another simulator without asking you. The holder tells the waiting sessions once it is done: after `StopProject` or `DeviceInteractionEndSession`, when its hold runs out, or when it ends. For a Claude Design project or the Xcode app nothing is refused: it toasts, messages the holding session so its agent can reply asking it to wait, and tells its own agent who holds it; a session that ends tells the sessions it shared with.

```text
⚠  Shared   iPhone 18 Pro (iOS 27.2) in this session  Xcode also in the web session      ← band
iPhone 18 Pro is in use by the web session. Asked it and waiting.                        ← toast
```

<sub>📁 [`mods/resource-watch`](resource-watch)</sub>

### 🧭 skill-finder

<!-- illustration: a small compass resting on an open toolbox, its needle pointing at one labelled drawer among several — finding the right tool that came with a new part. The needle is the single cobalt accent. -->

Finds [skills.sh](https://skills.sh) skills published by the maintainers of the packages a project uses, in every ecosystem it detects. A skill counts as official when it sits under the GitHub owner of the package's own repository:

| Ecosystem | Manifests read | Installs it follows | Where the owner comes from |
| --- | --- | --- | --- |
| JavaScript | `package.json`, workspace packages included | `pnpm add`, `npm install <pkg>`, `yarn add`, `bun add` | npm's `repository` field |
| Python | `pyproject.toml` (PEP 621, dependency groups, Poetry), uv workspace members included, `requirements.txt` | `uv add`, `uv pip install`, `pip install`, `poetry add`, `pdm add`, `pipenv install` | PyPI's source links, past funding links |
| Go | `go.mod` (direct requirements) | `go get` | the module path, for modules on GitHub |
| Rust | `Cargo.toml`, workspace members and target tables included | `cargo add` | crates.io's `repository` field |
| Swift | `Package.swift` | `swift package add-dependency` | the package URL |

It searches with `skills find --owner`, run through the project's JavaScript package manager, or else the first of pnpm, Bun and npm installed (pnpm in strict release-age mode). Community skills by anyone else are left out, as are an owner's skills with under 100 installs, which are most often repository chores. When it finds some, it asks you in Claude Code's question dialog which of the top three per package to install, and installs the ones you pick for Claude Code; where no dialog can be shown, Claude gets them in a note instead. A project hears of each skill once.

Nothing runs on a timer. The lookups run in the background at two moments:

- **After Claude installs a package** and the install succeeds.
- **When a session starts**, for the dependencies already in the project, up to 50. Once a project is scanned, a session start checks only each ecosystem's lockfile, one file each, and scans again only once one of them changes. Each package is looked up once and remembered across sessions, a package its registry does not have included.

It is in beta: asking in the question dialog is new, and how and when it asks may change. The mod installs only what you pick. Any `skills add` or `skills install` Claude runs itself goes to you first, whatever the permission mode or allow rules, auto mode included.

```text
> add hono to the api
Install honojs's official skills for hono?                                      ← dialog
[ ] hono (5.3K installs)   [ ] hono-jsx (1.1K installs)   [ ] Not now
Skill Finder: installed honojs/skills@hono                                      ← toast
```

<sub>📁 [`mods/skill-finder`](skill-finder)</sub>

### ▲ vercel-watch

<!-- illustration: a small lighthouse keeping watch over a rocket lifting off from a launch pad, with a little flag by the pad — following a launch until it is safely up. No triangles used as a symbol. The rocket's flame is the single cobalt accent. -->

After a `git push`, a pull request's branch included, or a `gh pr merge`, whether Claude runs it or you run it yourself with `!` in the prompt, follows the Vercel deployments of that commit (the default branch's new head after a merge) above the prompt, one entry per Vercel project, checked every 15 seconds. Toasts when each finishes. When one fails, it also tells Claude the project, commit, inspector link and deployment id, so Claude can tell you and read the build logs with the Vercel tools before changing anything. On a pull request's branch this sits beside the desktop app's pull request card, which counts the same Vercel check; the mod adds a toast per project as each preview finishes. It reads the commit statuses Vercel reports to GitHub, so it needs the [GitHub CLI](https://cli.github.com), signed in, and no Vercel login. It stays quiet about a commit that had already finished deploying, gives up after 3 minutes on a repository Vercel does not deploy, and stops following after 30 minutes.

```text
   Deploy   stockfind-web deploying  stockfind-api ready  main, 2m so far   ← band
Deploy failed: stockfind-web (main)                                         ← toast
```

<sub>📁 [`mods/vercel-watch`](vercel-watch)</sub>

### ▶️ youtube

<!-- illustration: a simple video screen with a play triangle, from which a ribbon of film unspools and turns into stacked sheets of paper with abstract wavy lines and small bookmark tabs for chapters — a video handed over as its transcript and chapters. No red play button. The play triangle is the single cobalt accent. -->

Finds YouTube links in a prompt (`watch`, `youtu.be`, `shorts`, `live` and `embed`, up to three per prompt) and fetches each video's title, channel, length, description, chapters and English transcript with [yt-dlp](https://github.com/yt-dlp/yt-dlp). They reach Claude beside the prompt, so you can ask it to apply a tutorial to your code. The transcript is in timestamped paragraphs, one every 30 seconds or so. If yt-dlp is not installed, the mod offers to install it with Homebrew, uv or pipx, and stops asking for the rest of the session if you say no.

```text
> apply https://www.youtube.com/watch?v=SfX43uIubj4 to the landing page
YouTube: added "4 UI Design Hacks to KILL boring designs" with its transcript   ← toast
```

<sub>📁 [`mods/youtube`](youtube)</sub>

---

<div align="center">

[MIT](../LICENSE) © [Tartiner Labs](https://tartinerlabs.com)

</div>
