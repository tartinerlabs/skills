# asc commands for a release

The `asc` CLI signs in with an App Store Connect API key from `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_PRIVATE_KEY_PATH`. Commands that change anything do so at once, without asking; with `--dry-run` they only print their plan. The write commands below are shown with `--dry-run`: run each one that way first, show the plan, and run it again without `--dry-run` once the user confirms.

Before the first write, check that `asc <command> --help` lists `--dry-run`. If it does not, the installed `asc` is older and still uses `--yes`: stop and ask the user to update `asc`. Run `--help` too when another flag here does not match the installed version.

## Finding things

```sh
asc apps                                  # <app-id> per app
asc versions <app-id>                     # <version-id>, state, release type, attached build
asc builds <app-id> --limit 5             # <build-id>, build number, version, processing state
asc status <app-id>                       # where the app stands on each platform
```

## Store listing

```sh
asc metadata pull <app-id> --dir AppStore/Listing          # once, into a new folder
asc metadata lint --dir AppStore/Listing                   # before every push and submission
asc metadata push <app-id> AppStore/Listing --dry-run      # the plan per locale
asc metadata push <app-id> AppStore/Listing                # pushes for real, after the user confirms
asc metadata push <app-id> AppStore/Listing --sync-screenshots --dry-run   # also remove and reorder screenshots
asc review-details set <version-id> --notes "$(cat AppStore/Review/notes.txt)" --dry-run
asc app-info categories <app-info-id> --primary PRODUCTIVITY --secondary UTILITIES --dry-run   # <app-info-id> from asc app-info <app-id>
```

Pass `--platform MAC_OS` (or `TV_OS`, `VISION_OS`) for another platform's version, and `--version-id` to push to a version other than the one being prepared.

## What to Test from the listing

Optional: only for a project whose testers need notes on every build. In `ci_scripts/ci_post_xcodebuild.sh`, for App Store–signed builds, write each locale's What's New as TestFlight's What to Test. `plutil` reads JSON and ships with macOS:

```sh
#!/bin/sh
set -eu
[ -d "${CI_APP_STORE_SIGNED_APP_PATH:-}" ] || exit 0

cd "$CI_PRIMARY_REPOSITORY_PATH"
mkdir -p TestFlight
for file in AppStore/Listing/*/metadata.json; do
  locale=$(basename "$(dirname "$file")")
  notes=$(plutil -extract whatsNew raw -o - "$file" 2>/dev/null || true)
  if [ -n "$notes" ]; then
    printf '%s\n' "$notes" > "TestFlight/WhatToTest.$locale.txt"
  fi
done
```

Xcode Cloud reads `TestFlight/` next to the project or workspace; put it there if the project is not at the repository root. To set the notes on a build by hand: `asc testflight notes <build-id> --locale en-US --body-file notes.txt --dry-run`, then without `--dry-run` once the user confirms.

## Starting and submitting a version

```sh
asc versions create <app-id> --app-version 1.3.0 --copy-from <live-version-id> --dry-run   # What's New is not copied
asc versions set <version-id> --release-type MANUAL --dry-run                                # or AFTER_APPROVAL, SCHEDULED + --release-date
asc versions check <version-id>                                                              # exits 1 and lists what blocks submission
asc versions attach-build <version-id> <build-id> --dry-run
asc versions submit <version-id> --dry-run
asc versions submit <version-id> --with-draft-items --dry-run                                # when a review submission already holds other items
```

## Resubmitting after a rejection

The rejected submission stays `UNRESOLVED_ISSUES`, and `asc versions submit` refuses the version. Resolve the item, then resubmit the same submission:

```sh
asc api GET /v1/apps/<app-id>/reviewSubmissions                    # <submission-id>
asc api GET /v1/reviewSubmissions/<submission-id>/items            # <item-id>
echo '{"data":{"type":"reviewSubmissionItems","id":"<item-id>","attributes":{"resolved":true}}}' \
  | asc api PATCH /v1/reviewSubmissionItems/<item-id> --body - --dry-run
echo '{"data":{"type":"reviewSubmissions","id":"<submission-id>","attributes":{"submitted":true}}}' \
  | asc api PATCH /v1/reviewSubmissions/<submission-id> --body - --dry-run
```

Patching the submission before resolving the item fails with HTTP 409. App Review's message is only in App Store Connect.

## Releasing

```sh
asc versions release <version-id> --dry-run                      # a manual release, once Pending Developer Release
asc versions phased-release <version-id> pause --dry-run         # or resume, complete (release to all users)
```

To turn phased release on for an update before it is released:

```sh
echo '{"data":{"type":"appStoreVersionPhasedReleases","attributes":{"phasedReleaseState":"INACTIVE"},"relationships":{"appStoreVersion":{"data":{"type":"appStoreVersions","id":"<version-id>"}}}}}' \
  | asc api POST /v1/appStoreVersionPhasedReleases --body - --dry-run
```

It becomes active when the version is released. An expedited review has no API: it is the form at https://developer.apple.com/contact/app-store/?topic=expedite.

## Without asc

Every step above has a place in App Store Connect: the version page (listing, What's New, build, release type, phased release, Add for Review), the TestFlight tab (What to Test), and App Review in the sidebar (messages and resubmission).
