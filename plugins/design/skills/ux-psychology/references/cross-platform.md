# Cross-Platform Apps

One codebase, two sets of user expectations. An iPhone user and an Android user bring different habits to the same screen (`rules/jakobs-law.md`), so the core decision is what follows each OS and what stays the same everywhere.

## Follow the OS vs Keep It Yours

| Follow each OS (users' muscle memory lives here) | Keep consistent across platforms (your product) |
|---|---|
| Back navigation — iOS edge swipe, Android system back | Brand, colour, typography, illustration |
| Navigation chrome — tab bar, top bar, sheets | Information architecture and screen order |
| Date/time pickers, action sheets, alerts | Content, copy, and terminology |
| Haptics and system feedback | Feature set and flows |
| Permission prompts and system dialogs | Layout of your own content |
| Share sheets, keyboards, autofill | Empty states, onboarding, error messages |

The common failure is shipping one platform's conventions to both — an iOS-style custom back chevron with no Android system-back handling, or iOS action sheets on Android. When in doubt, use the component that renders natively on each OS.

## React Native and Expo

This guide decides what follows each OS and what stays yours. How to build it is in Expo's own skills; load the one that matches the work:

| The work | Expo skill |
|---|---|
| Stacks, tabs, modals and sheets, headers, links | `expo-router` |
| Native controls: pickers, menus, toggles, sliders, bottom sheets, grouped forms | `expo-ui` |
| Native styling, icons, safe areas, blur and glass, alerts and media | `expo-native-ui` |
| Press feedback, gestures, haptics, transitions, reduced motion | `expo-animation` |

When they are not installed, use the native-backed stack and tabs and the native control on each OS, and check the installed versions before relying on an API.

### Back Navigation

- Android back is handled by the native stack. For a custom screen that must intercept it (an unsaved draft), use `BackHandler` and let the user leave after one confirmation (`references/android.md`).

### Layout

- `KeyboardAvoidingView` (or the router/screen's keyboard handling) so the focused field and primary button stay visible
- Touch targets: `hitSlop` to reach 44 pt (iOS) / 48 dp (Android) on small icons (`rules/fitts-law.md`)

### Foldables (iPhone Duo, Android Foldables)

A foldable is one app on two screens. Users fold and unfold mid-task, so the app keeps its state and changes only its layout.

- **Design for a phone that gets wider, not for a tablet, and decide by the window's width, not the posture.** Opening a book-style foldable such as iPhone Duo gives a wider screen, but an open clamshell phone is still phone-width, and a Split View window on an open screen can be narrow. Read the current width (`useWindowDimensions()` or the layout's own width) to decide when one column becomes two, and let the layout widen rather than switch to a different design. Keep the same features, screen order and state on both screens, as Jakob's Law needs (`rules/jakobs-law.md`).
- **Let the system place the chrome.** On iPhone Duo, the status bar, back button, toolbar items and tab bar move into a vertical rail on one edge when folded, sit on the edge of the open screen in landscape, and go back to top and bottom bars in open portrait. Expo Router's native `Stack` and `NativeTabs` move into the rail on their own. A JavaScript header or custom tab bar (`<TabList>`) does not, and leaves an empty gap or overlaps the rail. Back or Close stays first in the rail, then the main actions, then an overflow menu, so keep header actions few and give each one an icon.
- **Keep the fold free of anything to read or tap.** On a partly open device, content split across the fold is hard to read and easy to mis-tap. For two-pane screens (list and detail, map and results), prefer a system container that places the panes for you (Expo Router's `SplitView` or `@expo/ui`'s `ArrangementView` on iOS) over measuring the fold yourself. The system already moves alerts, menus and sheets off the fold.
- **Read the hinge only when the posture changes the task.** A camera or video app in a half-open, stood-up posture is the classic case: controls on the lower half, picture on the upper. `expo-hinge` (`useHinge()`) reports the angle and status on iOS and Android. On Android the status is never `closed`, so check for an angle near `0` instead. Most screens never need it.
- **Turn the rail off only for a full-screen experience.** Video players, cameras and games may hide it per screen (`expo-status-bar`'s `verticalBarBehaviorIOS="disabled"`). Keep the choice the same each time that screen shows, so the controls do not jump.
- **Orientation locks can be refused.** On iOS 27 a resizable app cannot rely on `requireFullScreen` or `lockAsync`, so a portrait-only screen still has to fill the screen when the device opens.
- **Check each posture** in the foldable simulator before calling the screen done: folded, open in both orientations, half open, Split View, folding with a screen open (scroll position and input survive), and a standard phone (no change).

These APIs are new and change quickly. Check the installed versions and the current Expo docs before relying on a name.

### Feedback

Every touchable shows a pressed state, and haptics mark selections and outcomes, sparingly. This guide decides that feedback is needed; `expo-animation` builds it.

### Text Input

- `keyboardType`, `autoComplete` (`"email"`, `"one-time-code"`, `"postal-code"`, …), and `textContentType` (iOS) so each OS autofills (`rules/defaults.md`)
- `returnKeyType="next"` and focus the next field on submit

### Expo Web

When the same code ships to the web, the web output is judged as a web app — load `references/web.md` for it: hover, keyboard, and focus states the native build never needed.

## Flutter and Others

Flutter, Kotlin Multiplatform, and Capacitor face the same split. The table at the top applies unchanged; Flutter's `Cupertino` widgets and adaptive constructors (`Switch.adaptive`, `showAdaptiveDialog`) are its tools for following each OS.
