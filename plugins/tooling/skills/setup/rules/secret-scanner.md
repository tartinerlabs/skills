# Secret Scanner

Secrets detection in the pre-commit hook to prevent accidental credential leaks. GitLeaks is the default; TruffleHog and Betterleaks are accepted if the project already uses one. Wire up whichever scanner the project has — do not add a second one to the hook. A TruffleHog job in CI alone does not make it the project's scanner. A scan in CI is opt-in and covered [below](#ci-opt-in).

## Prerequisite

A secret scanner must be installed on the system:

```bash
brew install gitleaks      # default
# or, if the project already uses one of these:
brew install trufflehog
brew install betterleaks
```

On Linux or Windows, install from the scanner's own releases or the system package manager.

## Hook

Add to `.husky/pre-commit` as the **first command** (before lint-staged), so secrets are caught before any other processing:

```bash
# GitLeaks (default)
gitleaks git --staged --redact --verbose
```

```bash
# TruffleHog (only if the project already uses it)
trufflehog git file://. --since-commit HEAD --results=verified,unknown --fail
```

```bash
# Betterleaks v2 (only if the project already uses it)
bash -o pipefail -c 'git diff --cached --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ | betterleaks stdin --git-diff --redact'
```

Include `unknown` in the TruffleHog results so credentials it cannot verify online still block the commit, matching GitLeaks's behaviour. Use exactly one scanner as the first hook command.

Betterleaks changed its flags in v2, so check `betterleaks version` first:

- **v2** has no `--staged`, so the hook pipes the staged diff in. The `bash` wrapper is there because Husky runs hooks with `sh`, which has no `pipefail` on Debian and Ubuntu.
- **v2's `-v` no longer means verbose**: it sends each secret it finds to that secret's provider to check whether it is live. Leave it out of hooks.
- **v1** takes GitLeaks's flags: `betterleaks git --staged --redact --verbose`.

Either way, add `--config .betterleaks.toml` when the project has that file. Betterleaks has not picked it up on its own since v1.10.

With the `pre-commit` framework, use the `betterleaks` hook from `https://github.com/betterleaks/betterleaks` instead.

### Why This Matters

Unlike the other tools here, secret scanning is **recommended for every project** — the cost of one leaked credential dwarfs the cost of the hook. Scanning the staged diff before the commit lands is the last cheap place to stop a key from entering git history, where it is expensive to fully purge. This is the one choice in the skill that is not really optional.

### Alternatives

The *scanner* is swappable — TruffleHog and Betterleaks are accepted alternatives (repo-wide) and some teams prefer server-side scanning (GitHub secret scanning, CI gates) as defence in depth. What is not a real alternative is *not scanning at all*. GitLeaks is the default because it is fast, local, and zero-config; swap the tool freely, keep the practice. It now gets security patches only, as its author has moved to Betterleaks; it stays the default while Betterleaks's commands are still settling.

## CI (opt-in)

Add this only when the user asks for it, and skip it when the CI config already runs a scanner. A hook runs only where it is installed, so commits made in the forge's web editor, or from a clone that never set the hook up, skip it. A CI job catches those.

Prefer TruffleHog with verified results only, even when the hook runs GitLeaks. It fails only on credentials their provider confirms are live, so example keys in docs and tests never block a pull request.

### GitHub Actions

```yaml
secrets:
  runs-on: ubuntu-latest
  permissions:
    contents: read
  steps:
    - uses: actions/checkout@<full-SHA>  # <latest release>
      with:
        fetch-depth: 0  # the scan reads commits, and the default checkout has only one
    - uses: trufflesecurity/trufflehog@<full-SHA>  # <latest release>
      with:
        version: <latest release>  # without the leading v; the default is an unpinned `latest`
        extra_args: --results=verified
```

Look up each release and its commit SHA rather than recalling them:

```bash
gh api repos/<owner>/<repo>/releases/latest --jq .tag_name
gh api repos/<owner>/<repo>/commits/<tag> --jq .sha
```

The action already passes `--fail`, and TruffleHog rejects the flag when it is repeated.

### Any other CI

Check out the full history and run the CLI at a pinned version:

```bash
trufflehog git file://. --since-commit <base> --branch HEAD --results=verified --fail --fail-on-scan-errors --no-update
```

`<base>` has to be a commit hash, because a branch name does not resolve in the copy TruffleHog scans:

- **Pull or merge request**: `git merge-base origin/<target> HEAD`.
- **Push**: the branch's previous commit. The first push of a new branch has none, and GitLab reports it as all zeros, so use the merge base with the default branch there.

`--fail-on-scan-errors` matters as much as `--fail`: without it, a base that does not resolve scans nothing and still passes.

### Running the hook's scanner instead

This is the stricter choice. It also catches credentials no provider can confirm, such as internal passwords, but example ones have to be allowlisted first. Scan only the new commits, with the same `<base>`, so an old finding does not fail every run:

```bash
# GitLeaks passes on a base that does not resolve, so check it first
git rev-parse --verify "<base>^{commit}" && gitleaks git --redact --verbose --log-opts="<base>..HEAD"
# Betterleaks v2
betterleaks git --redact --revision=<base>..HEAD
```

Run the GitLeaks CLI rather than `gitleaks-action`, which fails without a licence key on repositories owned by an organisation.
