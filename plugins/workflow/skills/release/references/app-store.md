# Apps on the App Store

Load this for an Apple platform app (an `.xcodeproj` or `.xcworkspace`) that ships through App Store Connect. Builds come from Xcode Cloud; the `xcode-cloud` skill plans those workflows. Every build from `main` can become the submission, so shipping a version is picking a build, not making one. Exact `asc` commands are in [asc.md](asc.md).

| Shared step | On the App Store |
|-------------|------------------|
| Start | Raise `MARKETING_VERSION`; add the version's store copy |
| Build up | Each change adds its line to What's New |
| Ship | Create the version, attach a tested build, submit for App Review, then release |
| Record | Tag the submitted build's commit; the forge release carries What's New |
| Patch | Fix on `release/X.Y`; Xcode Cloud's Release Fix workflow builds it |

Read App Store Connect freely. Push the listing, submit, release, pause or resume only after the user confirms the exact action: a submission goes to App Review, and a released version cannot be taken back.

## Version and build numbers

- **One place**: set `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` at the project level, Debug and Release, and remove them from every target. The app, its extensions, widgets and tests inherit them, so a bump changes two lines. An extension whose version differs from its app's gets a warning at upload and reports the wrong version.
- **Three numbers**: Apple's Info.plist reference asks for `CFBundleShortVersionString` as "three period-separated integers". App Store Connect accepts `1.0`, but start at `1.0.0` so the tag, the App Store and the project agree from the first release.
- **Build numbers**: leave `CURRENT_PROJECT_VERSION = 1`; Xcode Cloud numbers each build with a whole number that goes up from `1`, shown as `1.2.0 (42)`. Never reset Xcode Cloud's next build number: on iOS, StoreKit's `originalAppVersion` is the build number a customer first downloaded, which is how an app keeps existing users' access when it changes its business model. Mac apps need build numbers that keep going up across versions, so a Mac app moving to Xcode Cloud sets the next build number above its last one.
- **Patch and What's New**: a patch of fixes only may use a generic What's New line (Guideline 2.3.12); a minor or major version lists each change.

## Release notes: What's New

What's New is the only release note Apple shows users, and Guideline 2.3.12 requires it for every update: "Apps must clearly describe new features and product changes". So it is the project's one set of notes:

| Reader | Field | How it gets there |
|--------|-------|-------------------|
| App Store users | What's New in This Version | Pushed with the listing (below) |
| Forge readers | The release's body | Copied when the version is tagged |

TestFlight's What to Test is optional. Without it, testers see a build with no notes, which is fine for a small team that knows what changed. When testers need notes on every build, type them in App Store Connect, or add a build script that copies the listing's What's New ([asc.md](asc.md#what-to-test-from-the-listing)); never keep a separate testers' notes file.

Keep no `CHANGELOG.md`, archive folder or second notes file next to it: users and App Review never see them, and a developer changelog has to be rewritten for users anyway. Earlier versions' notes stay at their tags and in the forge's releases.

What's New is up to 4,000 characters per locale. Update every locale the listing has in the same commit as the change, or mark the others as needing translation before submission. A first version has no What's New; App Store Connect hides the field.

## The store listing

Keep the listing in the repository, in the folder `asc metadata pull` writes, such as `AppStore/Listing`: `version.json` with the copyright, and per locale `metadata.json` (description, keywords, promotional text, What's New, URLs, name, subtitle) with its screenshots. Keep the App Review notes beside it, and the demo account's user name, never its password.

| Change | Commit |
|--------|--------|
| What's New line | The commit of the change it describes |
| Review notes, promotional text, copyright, App Privacy, categories | The version-bump commit |
| A copy-only fix during a patch | `release/X.Y` only; `main` gets it in the merge back |

Text never needs a new build: lint the folder, preview the push with `--dry-run` and read the plan per locale, then push without it once the user confirms. Promotional text can change while a version is live; the other version fields lock once it is submitted. A field in App Store Connect that differs from the folder means someone edited the website: pull into a scratch folder, show the difference, and ask which one wins.

**App Review notes**: Guideline 2.3.1(a) asks that new features and changes be described "with specificity" in the Notes for Review. Say what changed, where to find it, and what App Review needs to try it: a demo account, sample data, a hardware or location need, or a purchase to test. Up to 4,000 bytes.

fastlane's `deliver` keeps the same listing as one text file per field in `fastlane/metadata`; prefer one tool and one folder format per project. Screenshot capture is separate: produce screenshots however the project does, and place them in the folder.

## Submitting

In Claude Code, hand a submission to the `workflow:app-store-submit` agent when it is available: it prepares the steps below and returns the actions for the user to confirm, then carries out only the confirmed ones when started again with them.

1. **Create the version** with the project's version string. Copying the previous version's listing is fine; What's New is always written fresh, from the repository.
2. **Pick the build**: the latest build of this version from `main` (or `release/X.Y` for a patch) that internal testers have used, with its export compliance question answered.
3. **Push the listing** and the review notes.
4. **Choose the release type**, and for an update whether to phase it (below).
5. **Run the readiness check** and fix everything it lists as blocking: state, build, export compliance, metadata and screenshots per locale, age rating, accessibility answers, review details, pricing and availability.
6. **Attach the build and submit** once the user confirms the app, version and build number. Then cut `release/X.Y` from that build's commit.

A submission refused because a review submission is already being prepared (an in-app purchase added on the website, say) can take those items along; name them before submitting them together.

**After a rejection**, read App Review's message in App Store Connect; the API does not return it.

- Metadata only: fix and push the listing, then resubmit. No new build.
- The build: fix it on `release/X.Y` (or `main` before the branch exists), attach the new build, resubmit, and move the tag if it was already made.
- Resubmit in place: mark the rejected item resolved, then resubmit the same review submission, which keeps App Review's message thread. A new submission fails while the old one is unresolved.

Bug fixes are not held up by other guideline issues except legal and safety ones; App Review may let a fix through and ask for the rest in the next submission.

**Expedited review**: only for a critical bug in the live version or a launch tied to a dated event the app is part of, and only once the version is submitted. Put the steps to reproduce, or the event, its date and the app's part in it, in the review notes, then use the form on Apple's contact page. App Review grants it "as allowed by availability and demand"; scheduling the release ahead of an event is better than asking for speed.

## Releasing

| Type | Goes live | Use for |
|------|-----------|---------|
| Automatic | When App Review approves | Updates with nothing to coordinate |
| Manual | When someone releases it after approval | A server change, purchase or feature flag that must go first |
| Scheduled | After approval, no earlier than a set date | A launch date or an event |

A manual release waits in Pending Developer Release, with a reminder from Apple after 30 days. A released version can take up to 24 hours to appear everywhere and cannot be taken back; the only way back is a new version.

**Phased release**, for updates only: over seven days the update goes to 1%, 2%, 5%, 10%, 20%, 50% and then 100% of users with automatic updates on. Anyone can still download it from the App Store, so it slows how far a problem spreads rather than who can get the version.

- Phase every update unless it fixes something users are hitting now: phasing would keep that fix from most of them for a week.
- Pause when crashes, reviews or support show a problem. Pauses add up to 30 days at most; resuming continues from the day it stopped.
- Release to all users once the version looks healthy. Watch its crashes and reviews daily while it phases; that is what the seven days are for.

An app with its own remote feature flags can release automatically without phasing and roll features out behind the flags instead.
