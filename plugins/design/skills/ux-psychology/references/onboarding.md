# Onboarding

How the rules apply to a consumer app's first run: from the first screen after install to the first real action in the app. Load this alongside the platform guide, and with `paywalls.md` when the sequence ends in a paywall. Expert tools, internal apps, and utilities with nothing to set up need little of this. For them, show the product and get out of the way (`mobile.md`, Onboarding).

Onboarding is a showcase moment: it carries the product's full visual direction and its warmest voice (the `visual-design` skill, when installed). It is also the first time the person decides whether to trust the app with their name, their data, and their permission to interrupt them.

## What the Sequence Has to Do

A good first run does six jobs, in this order. Skip any job the product does not need, but do not reorder them.

| # | Job | Why it comes here |
|---|---|---|
| 1 | **Make the promise.** One sentence on what changes for the person | Nothing else is worth reading until they know why the app exists (`rules/scanning.md`) |
| 2 | **Start a relationship.** The app introduces itself and learns the person's name | A name used back turns a form into a conversation, and it is a small first commitment (`rules/commitment.md`) |
| 3 | **Teach the one idea.** The concept the whole app is built on, shown working | People who understand the model make sense of every later screen (`rules/cognitive-load.md`) |
| 4 | **Ask for what it needs.** Each permission explained, then asked | Value before the ask (`rules/reciprocity.md`); each system prompt is often one-shot (`mobile.md`) |
| 5 | **Do visible work.** Import, analyse, or set up, with progress the person can see | Seeing the work done for them makes the result feel earned and the wait shorter (`rules/system-status.md`, `rules/goal-gradient.md`) |
| 6 | **Hand over.** The paywall, if any, then the first real screen with their data in it | The peak of the sequence is their own data appearing; end there (`rules/peak-end.md`) |

The whole sequence should take under a minute for someone who reads everything. Every screen has one job, one idea, and one primary action (`rules/von-restorff.md`).

## The Screens

A typical sequence for an app with a mascot. The no-mascot version of each screen follows the table.

| Screen | Content | Primary action | Secondary |
|---|---|---|---|
| Welcome | Product name, the promise in one large headline, the mascot or signature visual, any real award or recognition | Advance ("Get started", or a greeting back to the mascot) | Sign in, for returning users |
| Introduction | The app introduces itself, faded in line by line: who it is, what it will do for them | "OK" or "Nice to meet you" | None |
| Name | "…and who are you?" with one large text field, keyboard up | Arrow or "Continue", enabled once a name is typed | Skip |
| Welcome back by name | "Let's get to know each other, [Name]!" Short, auto-advances or one tap | Continue | None |
| Concept explainer (1–3 screens) | The core metric or model, animated, with handwritten-style annotations | Continue | None |
| Permission explainer (one per permission) | What the permission makes possible, shown, not just described | "Continue" or "Go for it", which triggers the system prompt | "Not now" or "Skip" |
| Personalisation (optional, 1–3 screens) | Goals, preferences, or a starting level, as large tappable choices | Continue | Skip, with a sensible default |
| Setup | A checklist of real steps with progress bars and the person's own numbers | Auto-advances when done | None |
| Paywall (optional) | See `paywalls.md` | Start trial | Close, clearly visible |
| First real screen | Their own data, already filled in, with the day's verdict (`rules/verdicts.md`) | The screen's normal primary action | None |

**Without a mascot** (`rules/mascots.md` decides), the sequence keeps the same jobs:
- **Welcome**: the signature visual (their future data, the map, the chart, the stack of items) takes the mascot's place, drawn with plausible sample content.
- **Introduction**: merges into Welcome. The product speaks in the first person plural ("We'll let you know before anything runs out") or addresses the person directly, but does not invent a character.
- **Name**: still worth asking when the app greets them daily. Ask it as "What should we call you?" Skip the screen when the app never uses the name.
- **Concept, permissions, setup, hand-off**: unchanged. The signature visual animates where the mascot would have reacted.

## Screen Details

### Welcome

- **Headline**: the promise, in the person's terms, at the display size. "The fitness app that knows when to rest", not "Welcome to [App]".
- **One visual**, at least a third of the screen: the mascot in its welcome pose, or the signature visual.
- **Recognition only if real**: an award, a rating count, or a press mention, small and near the bottom. Never invented (`rules/deceptive-patterns.md`).
- **One button.** Its label can be the person's first line in the conversation ("Hi, [Mascot]") when there is a mascot; otherwise a plain verb.
- **Sign in** as a quiet text link for people reinstalling. Never make new users choose between sign in and sign up before they know what the app is.

### Introduction and Name

- **Reveal text line by line** (about 0.3–0.6 s per line, faster for short lines). The first line can be faded, the second full strength: the eye follows the reveal. Under Reduce Motion, show all lines at once.
- **Hold the button until the text has finished**, then fade it in at the position it will keep for the whole sequence, so the layout does not jump. A tap anywhere during the reveal finishes it at once and shows the button; never make people wait for text they have already read. Keep a full screen's reveal under about 2 seconds. Under Reduce Motion the text and the button appear together.
- **Ask one thing per screen**, in very large type (the input text at display size). Autofocus the field, raise the keyboard, and put the continue control next to the field or on the keyboard's return key, so it stays above the keyboard.
- **Use the name straight away**, on the next screen, and then where a person would use it: greetings, celebrations, the paywall's opening line. Not on every screen, and never in error messages ("[Name], that didn't work" reads as a scolding).
- **Name rules**: accept any characters, any length within reason, and emoji. Trim spaces. Do not split into first and last name. Let them change it later in settings. If they skip, never use a placeholder like "there" or "friend" in a way that looks like a bug.

### Concept Explainer

Show the one idea the app is built on (a score, a path, a balance, a countdown) as a short animation before any real data exists.

- **Animate the idea, not the interface.** A chart that builds itself, a marker that moves along it, a range with "too low" and "too high" written at each end. Sample data, clearly illustrative.
- **Annotate by hand.** Handwritten-style labels and arrows on the animation explain it without a paragraph. Keep them to two or three words each.
- **One sentence below**, at body size, saying what the person will do with it: "Staying inside the path means building fitness without overdoing it."
- **One to three screens at most.** If the idea needs more, it is too complicated for onboarding; teach the rest in context (`rules/progressive-disclosure.md`).
- **Reduce Motion**: show the final frame with the annotations in place.
- **Connect the screens**: when two explainers follow each other, morph the first into the second (the path collapses into the next concept's range, the marker moves to its new place) so they read as one idea growing, not two slides.

### Permission Explainers

One screen per permission, directly before its system prompt (`mobile.md`, Permission Requests; `rules/reciprocity.md`).

- **Headline**: the benefit, as an action they want. "Bring your history on board", "Keep your momentum", "Stay on track".
- **Body**: what the app does with it, in their terms, and what it does not do. "Your health data never leaves this device."
- **Show it**: an illustration of the result (a notification preview, their history filling in, a map with a route), not a picture of the permission dialog.
- **Steps when the system prompt has choices.** For data access with many toggles (health data), tell them what to pick before the prompt opens: "1. Allow all topics. 2. Share all recorded data", with why for each.
- **Buttons**: a primary that triggers the system prompt ("Connect to Health", "Go for it") and a visible secondary ("Not now", "Skip"). Never a single "Allow" that looks like the system's button (`rules/deceptive-patterns.md`).
- **After the prompt**: move on whatever they chose. If they declined, say once, without guilt, where to turn it on later, and keep the feature reachable with an explanation in place of the data.
- **Ask late when it can wait.** Notifications in particular earn more acceptances after the person has seen something worth being notified about. Put that ask at the end of onboarding or after the first real use, not at launch.
- **Already decided**: check the current status first and skip the screen when the permission is granted. When the system will not show the prompt again, the button opens the app's page in system settings instead, and says so.

### Personalisation

- Large tappable cards, not dropdowns. One question per screen.
- Default to the most common answer and let them skip (`rules/defaults.md`).
- Use every answer visibly later. A question whose answer never changes anything is a cost with no return (`rules/reciprocity.md`).

### Setup ("Let's make this yours")

The screen where the app imports, analyses, or prepares, showing the work as it happens.

- **A short checklist of real steps**, each with its own progress bar and a check mark when done: "Summarising each of your 2,237 workouts", "Analysing your health trends", "Preparing your daily readiness".
- **The person's own numbers**, counting up as they are processed. Real numbers make the work credible and personal.
- **Only real work.** Show what the app is actually doing, as fast as it does it. A short minimum per step (about 0.5–1 s) is fine so each check registers, but never pad a finished task to look busy, and never show steps that are not happening (`rules/deceptive-patterns.md`).
- **The mascot or signature visual stays on screen** and reacts when the last step completes.
- **If it takes longer than a few seconds**, let them continue into the app and finish in the background (`mobile.md`, Interruptions and State).
- **If there is nothing to import** (a new user), replace the counts with what was set up: "Your week starts Monday", "Reminders set for 9am".

### Companion Devices and Surfaces

A watch app, widget, or Live Activity that carries the app's daily answer is worth one screen, after setup and before the hand-off, for the people who have the device:

- **Show it only when it applies**: the watch screen only when a paired watch is detected or likely, a widget screen on every phone
- **Show the companion with the person's own result** where the setup produced one, rendered in a device frame, with two or three small cards around it naming what it shows
- **One headline, one sentence, one button** ("Got it"), plus a secondary "Add widget" or "Open on your watch" only when the platform lets the app start that action; otherwise say where to find it in one line
- **Never block on it**: the screen is informational, and adding the widget can wait for later (`rules/progressive-disclosure.md`)

### Hand-off

- The paywall, when there is one, comes after the setup screen, so it can name what the person just set up (`paywalls.md`, Framing and Pricing). It opens with their name and the outcome they chose.
- Its close button is visible, and closing it lands them in the app with their data, not in a second offer.
- The first real screen opens with their data already in it and a verdict for today (`rules/verdicts.md`). An empty first screen after a long onboarding wastes the build-up (`rules/peak-end.md`).

## Pacing, Progress, and Escape

**Keep the scene still between conversational screens.** Where several screens share one illustrated scene (the mascot in its setting, the signature visual), keep the scene in place and cross-fade only the words and the button area. A scene that slides in fresh on every screen reads as a new chapter each time and makes a short sequence feel long. Change the scene once, when the topic changes (from introduction to setup).

- **Progress indicator**: segmented dots or a short bar at the top. Count only the screens that need input; auto-advancing screens do not need a dot.
- **Back works everywhere** except after a system prompt has been answered.
- **Skip**: a quiet control on optional screens (name, personalisation), never on the permission explainer's primary. Skipping the whole sequence is fine for returning users.
- **Resume**: if the app is killed mid-onboarding, return to the same screen with answers kept (`mobile.md`).
- **One button position** for the whole sequence: the same shape, place, and height on every screen (the `visual-design` skill's actions rule).

## Voice

- **Talk like a coach, not a system.** Short sentences, contractions, second person, a little personality. "But enough about me. This is about you!" works; "Please provide your name to continue" does not.
- **Personality in low-stakes moments only.** Permission explainers and the paywall stay plain about what happens (`rules/emotional-design.md`).
- **Promise only what the app does.** No "the best", no claims the product cannot back.

## Platform Implementation

### React Native and Expo

- **Screens**: a dedicated Expo Router group (`app/(onboarding)/…`) on a native stack, with a stored `hasOnboarded` flag read before the first render, so returning users never flash the onboarding. Gate with a redirect from the root layout.
- **Name input**: `TextInput` with `autoFocus`, `autoComplete="given-name"`, `textContentType="givenName"` (iOS), `returnKeyType="next"`, and `onSubmitEditing` to advance. Keep the continue control above the keyboard with `KeyboardAvoidingView` or the screen's keyboard handling.
- **Text reveal and concept animation**: `react-native-reanimated` (entering animations, shared values driving `react-native-svg` paths for a chart that draws itself). Read `useReducedMotion()` from Reanimated and render the final state when it is on.
- **Mascot animation**: a state-machine runtime lets one file hold every pose and blend between them (`rive-react-native`, with `setInputState` driving the expression). One-shot celebrations can use `lottie-react-native`. Check the installed versions before relying on either.
- **Permissions**: every `expo-*` permission API returns `granted`, `status`, and `canAskAgain`. Call the `get…PermissionsAsync()` method first and skip the explainer when `granted`. When `canAskAgain` is `false`, the button calls `Linking.openSettings()` and its label says it opens Settings. For notifications, `Notifications.requestPermissionsAsync()` from `expo-notifications`; on iOS, treat a provisional status as allowed.
- **Haptics**: `expo-haptics` `selectionAsync()` as each setup step checks off, `notificationAsync(Success)` when setup completes (`cross-platform.md`, Feedback).
- **Persist answers** as they are given (`expo-secure-store` for anything sensitive, otherwise the app's normal storage), so a killed app resumes in place.

### Apple Platforms (SwiftUI)

- A full-screen flow presented over the app (`.fullScreenCover`) gated by an `@AppStorage` flag.
- Notifications: `UNUserNotificationCenter.current().notificationSettings()` to check, `requestAuthorization(options:)` to ask. HealthKit: `HKHealthStore.requestAuthorization(toShare:read:)`; HealthKit never reveals whether read access was denied, so design the explainer and the empty state to work either way.
- `@Environment(\.accessibilityReduceMotion)` for the reveals and explainer; `.sensoryFeedback` for the setup checks.

### Android (Compose)

- Notifications need the `POST_NOTIFICATIONS` runtime permission on Android 13 and later. Use `rememberLauncherForActivityResult(RequestPermission())`. `shouldShowRequestPermissionRationale` is false both before the first request and after a permanent denial, so it cannot decide alone: store whether the app has asked before, show the explainer and the system dialog when it has not, and send the person to settings only when it has asked, permission is still denied, and the rationale check is false.
- Android stops showing the dialog after repeated denials, so the settings route matters more than on iOS.
- Respect the system's animator duration scale and remove-animations setting for the explainer.

## When Auditing

- Onboarding that opens with sign-up, account creation, or a permission prompt before the promise
- System permission prompts with no explainer before them, or explainers styled as system dialogs
- A name asked for and never used, or used in error messages
- More than three concept screens, or a concept shown only as text
- A setup screen with invented steps, padded delays, or no real numbers
- A paywall before the person has seen anything of the product, or one with a hidden close button
- An empty first screen after the sequence ends
- Animations that ignore Reduce Motion
- The primary button moving or changing shape from screen to screen, or appearing only after a reveal that a tap cannot skip
- Each conversational screen sliding in a fresh scene, or explainers shown as unconnected slides
- A watch or widget screen shown to people without the device, or one that blocks the sequence
- No way back, no skip on optional questions, or a killed app restarting the sequence

## Neighbouring Skills

This guide decides what each onboarding screen must do and in what order. When installed, defer to:
- the **visual-design** skill for how the screens look (they are showcase screens) and for the mascot's drawing
- an **animation** skill for timing, springs, and the explainer's motion
- a **copywriting** skill for headline and button wording
