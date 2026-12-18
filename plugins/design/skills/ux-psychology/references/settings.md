# Account and Settings Screens

How the rules apply to the screen people open from their avatar or a Settings tab: who they are, what they pay for, how the app behaves, where to get help, and the legal small print. People visit it rarely and with one errand in mind, so it is judged on how fast that errand is found. Load this alongside the platform guide.

## Where It Lives

- **One entry, in the place the platform teaches.** A Settings or Profile tab when the app has room in its tab bar; otherwise an avatar button in the header of the main screen that opens the hub as a sheet or pushes it. On the web, the avatar menu at the top right (`references/web.md`). Pick one and do not also add a gear on every screen (`rules/jakobs-law.md`)
- **The avatar shows the person**: their photo or initials, never a generic silhouette once they have given a name. A small dot on it may flag something that needs them (an expiring card, a failed sync), and nothing else
- **A sheet suits a hub of a few groups**; a full screen suits one with many. Either way, rows inside it push their own screens, and the hub keeps its scroll position when they come back

## Order and Grouping

People scan settings for one word (`rules/scanning.md`), so group rows under short headings and keep the order stable between versions:

1. **Who they are**: name, photo, and the account's status in one header block. Tapping it opens the details they gave (name, birthday, height, goals), each editable in place
2. **Their plan**: what they pay for and when it renews, or the free plan with the one upgrade entry (`references/paywalls.md`, Upgrade Entries Inside the App). Subscribers see a **Manage subscription** row that opens the store's own management screen, and every app with purchases keeps a **Restore purchases** row here. Perks that come with the plan (partner discounts, early features) sit under it
3. **How the app works for them**: units, notifications, connected devices and health sources, language, and an appearance row on Android only (Apple platforms follow the system setting; the visual-design skill's colour rule covers why). These are the rows people change most after setup
4. **Help**: tips or a guide, FAQ, and a way to reach a person (email or in-app chat) with the app version and device attached automatically
5. **Getting involved** (optional): write a review, recommend to a friend, follow on social, join a beta
6. **Legal**: privacy policy, terms, data export, delete account, sign out

Group headings are one or two words ("Personalise", "Need help?", "Legal"). Destructive rows (delete account, sign out) come last, apart from the rest, and confirm before acting (`rules/error-prevention.md`). Deleting an account must be as findable as creating one (`rules/deceptive-patterns.md`); App Store and Google Play both require in-app account deletion for apps that let people create one.

## Rows

- **One row style**: an icon tile, the label, the current value on the trailing side in the secondary colour ("Metric", "Monday", "On"), then the row's signifier (the `visual-design` skill's surfaces rule)
- **The trailing glyph says where the row goes** (`rules/signifiers.md`): a chevron for a screen inside the app, an outward arrow for anything that leaves it (a website, the store, the system Settings app, a social profile), a switch for a setting that applies at once, nothing for a row that opens a sheet or picker in place
- **Explain a setting below it, not in a help screen.** A footnote under a toggle or group says what it changes and why someone would want it: "Show the score as a percentage instead of a word." One or two sentences, in the secondary colour
- **Apply changes immediately.** No Save button on settings; a change shows its effect on the next screen. A change that cannot be undone, or that affects data (switching units converts history), says so before it applies
- **Link system settings, do not copy them.** Notification permission and location access live in the OS; the row shows their state and opens the system screen (`references/apple.md`, `references/android.md`)
- **Health data access can be unknown.** On Apple platforms HealthKit never reveals whether read access was denied, so a health row must not claim "On" or "Off" for reads. Show what the app can see instead ("Last synced: today, 7:02" or "No sleep data yet"), say where to change access (the Health app's Sharing settings), and let the empty states work either way (`onboarding.md`, Platform Implementation). Where the platform does report the state, as with Health Connect on Android, show it

## Units and Regional Preferences

Defaults follow the device locale (`rules/defaults.md`), but people often want something else: a runner in a metric country who thinks in miles, a week that starts on Sunday where the locale says Monday.

- **Offer the overrides that matter for the data the app shows**: distance and weight units, energy (kcal or kJ), temperature, first day of the week, 12- or 24-hour time
- **Show the current value**, starting as "Automatic (Metric)" so people can tell the locale chose it
- **Store data in one canonical unit** and convert for display, so switching units never loses precision or rewrites history

## Asking for a Review

- **The system prompt does the asking, at a good moment.** Call the store's review request after a success the person will feel (a finished workout, a week of streaks, a goal reached), never at launch, never during a task, and never from a button: the system may not show anything, and the platforms limit how often it can appear (`rules/peak-end.md`)
- **A permanent "Write a review" row** in settings is the button version. It opens the store's review page directly rather than the system prompt
- **Never gate a review on happiness.** Asking "Do you like the app?" first and sending only the yeses to the store is review gating, against both stores' rules and a fake social proof pattern (`rules/deceptive-patterns.md`). Feedback for unhappy people goes to the Help row, offered to everyone

## Recommending the App

- **A share row or a small illustrated card** in settings opens the system share sheet with a short, editable message and the store link. One place, never a pop-up
- **Rewards for referrals are a business decision**; when there are any, state exactly what each side gets and when, on the card itself (`rules/reciprocity.md`)

## Promoting the Maker's Other Apps

A small studio's other apps are fair to mention to people who already like one of them, as long as it is clearly an ad and stays out of the way:

- **One card, at the bottom of settings**, above the legal group or in the footer. Never in onboarding, a task flow, the home screen, or a notification
- **Label it** ("Our other app", "More from us") so it does not read as a feature of this app (`rules/deceptive-patterns.md`, disguised ads)
- **The card opens the store page in place** (the system's in-app store sheet where the platform has one), so the person does not leave the app for an ad
- **Hide it once they have the other app**, when the platform lets the app know

## The Footer

The bottom of the settings list is where people look for the small print, and where a support conversation starts:

- **App version and build number**, selectable or copyable, so people can quote it to support
- **Copyright and the legal entity**, and any regulatory line the product needs (the not-medical-advice line for health apps, the regulated-entity line for finance; `rules/verdicts.md`, figures people might act on)
- **A short sign-off** in the brand's voice is fine here ("Made by a small team, with care"); the footer is low stakes (`rules/emotional-design.md`)

## Platform Implementation

- **Apple (SwiftUI)**: `Form` or `List` with `.listStyle(.insetGrouped)`, a `Section` per group with its header and a footer for the explanation, `NavigationLink` rows for the chevron, `Link` rows (shown with an `arrow.up.right` symbol) for anything leaving the app. For purchases: the `.manageSubscriptionsSheet(isPresented:)` modifier for Manage subscription, and `AppStore.sync()` for Restore purchases, called only from the row's tap because it can ask for the person's App Store credentials. For reviews: read `@Environment(\.requestReview)` and call it after a success, never from a button tap; the Write a review row opens the product page URL with `?action=write-review` appended
- **Android (Compose)**: a `LazyColumn` of `ListItem`s with `headlineContent`, `supportingContent` for the footnote, and `trailingContent` for the value, switch, or icon (`Icons.AutoMirrored.Filled.KeyboardArrowRight` for a screen, an open-in-new icon for external links). The Play In-App Review API covers the review prompt; open the Play subscriptions screen for Manage subscription
- **React Native and Expo**: a grouped `ScrollView` or `SectionList` styled from the theme, `expo-router` `Link` rows for screens and `Linking.openURL` for external ones. `expo-store-review`: check `StoreReview.hasAction()` before calling `StoreReview.requestReview()` after a success, and use `StoreReview.storeUrl()` (from `ios.appStoreUrl` and `android.playStoreUrl` in the app config) for the Write a review row. Restoring purchases goes through the purchases library in use

## When Auditing

- More than one way into settings, or a gear on every screen
- No Restore purchases row in an app that sells subscriptions or unlocks; Manage subscription missing or rebuilt instead of opening the store's screen
- Account deletion missing, or harder to find than sign-up
- Rows with no trailing signifier, or a chevron on a row that opens a website
- Toggles with no explanation where the effect is not obvious
- Unit or week-start settings missing in an app that shows distances, weights, or weekly data
- A review prompt on launch, from a button, or behind a "Do you like the app?" gate
- A cross-promotion card outside settings, unlabelled, or still shown to people who already have the other app
- No app version anywhere a person could quote it to support

## Neighbouring Skills

This guide decides what the account and settings screens hold and in what order. When installed, defer to:

- the **visual-design** skill for row styling, icon tiles, and the grouped list's surfaces
- the **accessibility** skill for switch labels and the reading order of rows and their footnotes
- the store's own review and subscription documentation for what the review prompt and subscription management must do
