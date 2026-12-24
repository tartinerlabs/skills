# release-notes

Drafts App Store release notes for an Xcode project when its version changes.

In an Xcode project, the mod shows the app's `MARKETING_VERSION` and build above the prompt, with the number of commits since the last release. When a turn, or anything between sessions, changes the version, Haiku drafts App Store "What's New" notes from those commit subjects, and a toast says where they went. With fastlane, they go to `fastlane/metadata/<locale>/release_notes.txt`. Without fastlane, they become a `## <version>` section in `CHANGELOG.md`. It works in the terminal and the desktop app.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- **Above the prompt:** a band such as `Release  2.4.0 (41)  notes drafted  12 commits since v2.3.0`. Before they are written it reads `notes not drafted  /draft-release-notes`.
- **Bump the version:** ask Claude to "bump the version to 2.4.0". When the turn ends, the mod drafts the notes and toasts `Release notes for 2.4.0 drafted in fastlane/metadata/en-US/release_notes.txt`.
- **Draft again:** run `/draft-release-notes` to draft the notes for the current version again, replacing what is there. The reply shows the notes and the file they went to.
- **Where the notes go:** with fastlane, the `default` locale, else `en-US`, else the first locale. Without fastlane, a new section in `CHANGELOG.md`; a section already there for the version is left alone, except by `/draft-release-notes`.

The last release is the newest tag, or the commit that set the previous version when the repository has no tags. The first time the mod sees a repository, it only records the version and drafts nothing.

## What it runs and sends

- **Commands:** `git rev-parse`, `git ls-files`, `git describe --tags`, `git log`, `git show` and `git rev-list` in the current repository, at the start of each session, after each turn and when you run `/draft-release-notes`.
- **Network:** when it drafts notes, it sends the version number and up to 200 commit subjects since the last release to Anthropic's Haiku model, through Claude Code under your own account. Commit bodies, diffs and code are not sent. With no commits, it writes a stock line and sends nothing.
- **Files it reads:** the Xcode project file (`project.pbxproj` or `project.xcproj`), the `fastlane/metadata` folders and `CHANGELOG.md`.
- **Files it writes:** `fastlane/metadata/<locale>/release_notes.txt` or `CHANGELOG.md`, inside the repository only. A path that a symbolic link sends outside the repository is left alone.
- **Outside the project:** it records the last version it saw, and the version it drafted for, per repository path in Claude Code's plugin store, `~/.claude/plugins/store/`.
- **What it adds:** the `/draft-release-notes` command.
- **What it blocks:** nothing.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install release-notes@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **No band.** The mod needs a git repository with a committed `.xcodeproj` that sets `MARKETING_VERSION` as a number, such as `2.4.0`. A version set from another build setting, like `$(VERSION)`, is skipped. `/draft-release-notes` replies `No Xcode project with a MARKETING_VERSION in this repository.` in that case.
- **The version changed but no notes were drafted.** The first time the mod sees a repository it only records the version. Run `/draft-release-notes`. If the toast says `the model gave no answer`, try again later.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. To draft notes, it sends your version number and commit subjects to Anthropic's Haiku model through Claude Code, under your own account, and Anthropic's privacy policy applies.

## License

MIT
