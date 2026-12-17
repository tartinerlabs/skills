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

First-class path. Check the installed versions before relying on an API.

### Navigation

- Use Expo Router's (or React Navigation's) native-backed **stack** — it gives the iOS edge swipe and Android predictive back without extra code
- Tabs: Expo Router's `NativeTabs` (`expo-router/native-tabs`) renders each OS's real tab bar — Liquid Glass on iOS 26+, Material on Android — instead of a JavaScript imitation of one
- Modals: `presentation: "modal"` or `"formSheet"` on a stack screen, which maps to native sheets on iOS
- Android back: handled by the native stack; for custom screens that must intercept it (unsaved draft), use `BackHandler` and let the user leave after one confirmation (`references/android.md`)

### Platform Differences in Code

- `Platform.select({ ios: …, android: … })` or `.ios.tsx` / `.android.tsx` files for the few components that truly differ — keep the logic shared
- Native date/time pickers (`@react-native-community/datetimepicker`) rather than one custom picker for both
- `Alert.alert` for system alerts; an action sheet on iOS and a bottom sheet or menu on Android for option lists
- `@expo/ui` renders real SwiftUI on iOS and Jetpack Compose on Android from React — its Universal components give each OS its native controls from one component tree, which is the "follow the OS" column above in one package
- Before choosing an `@expo/ui` component, map what the installed version offers: check its version in `package.json`, then read the installed package's type definitions for what each entry point exports — the package root (Universal), `@expo/ui/swift-ui`, and `@expo/ui/jetpack-compose`. The package changes quickly, so a remembered component list is often out of date. When it is not installed yet, read the current Expo docs instead
- `expo-glass-effect` (`GlassView`) only for custom floating controls that need glass; it falls back to a plain `View` below iOS 26 and on Android, so the design must work without it

### Layout

- `react-native-safe-area-context` (`useSafeAreaInsets`, `SafeAreaView`) for notches, home indicators, and Android edge-to-edge insets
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

- `Pressable` with a visible pressed style on every touchable; `android_ripple` on Android
- `expo-haptics`: `selectionAsync()` for picker and toggle changes, `notificationAsync(NotificationFeedbackType.Success | Warning | Error)` for outcomes, `impactAsync()` for physical-feeling moments — sparingly
- Motion details (springs, gestures with Reanimated) belong to an animation skill when installed; this guide only decides that feedback is needed

### Text Input

- `keyboardType`, `autoComplete` (`"email"`, `"one-time-code"`, `"postal-code"`, …), and `textContentType` (iOS) so each OS autofills (`rules/defaults.md`)
- `returnKeyType="next"` and focus the next field on submit

### Expo Web

When the same code ships to the web, the web output is judged as a web app — load `references/web.md` for it: hover, keyboard, and focus states the native build never needed.

## Flutter and Others

Flutter, Kotlin Multiplatform, and Capacitor face the same split. The table at the top applies unchanged; Flutter's `Cupertino` widgets and adaptive constructors (`Switch.adaptive`, `showAdaptiveDialog`) are its tools for following each OS.
