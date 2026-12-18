# Cross-Platform Apps (React Native, Expo, Flutter)

A cross-platform app's look is one design, defined once and shared by both platforms. Brand colour, type, imagery, and content stay the same everywhere. System chrome (tab bars, sheets, alerts, pickers) follows each OS. The tokens live in code, so define them once and import them everywhere.

## Tokens in React Native and Expo

- **One theme module** exporting colour, type, spacing, radius, and shadow tokens named by role. Components never use raw hex values or numbers.
- **Light and dark** as two objects of the same shape, chosen with `useColorScheme()`. Use the theme provider when a library supplies one (React Navigation's `ThemeProvider`, Tamagui, NativeWind's dark variants, Unistyles).
- **NativeWind / Tailwind**: put the tokens in the Tailwind theme and use CSS variables for light and dark, as on the web
- **Navigation chrome**: pass the tokens to React Navigation's theme or Expo Router's native tabs so headers and tab bars match, while keeping native components
- **`@expo/ui`**: its components are real SwiftUI and Jetpack Compose views inside a `Host`, so tokens reach them through each component's own props and modifiers (`font` and `foregroundStyle` on the SwiftUI side) rather than a React Native `style`. The package changes quickly, so read the installed version's type definitions for the components and modifiers it exports before mapping tokens onto them. When it is not installed yet, read the current Expo docs.

## Fonts

Apple's system fonts (SF Pro, SF Mono, New York) are licensed for Apple platforms only. They cannot be bundled into an Android build, and Android's default (Roboto) looks different. For one consistent look, bundle an open-licence font on both platforms instead of relying on the system font.

| Apple system face | Open-licence replacements | Notes |
|---|---|---|
| SF Pro (text and display) | Inter, Geist | Inter is the closest match. Geist has more character and pairs with Geist Mono. |
| SF Pro Heavy/Black | Inter Display, Inter Tight, Geist at 800–900 | Heavy display weights for headlines and hero numbers |
| SF Pro Expanded | Archivo (width axis), Unbounded | Wide display headlines |
| SF Pro Rounded | Nunito, Manrope | Character-led directions |
| SF Mono | Geist Mono, JetBrains Mono | Timecodes, codes, tabular data |
| New York | Newsreader, Source Serif 4 | Editorial directions |

- Ship the font's licence file (usually SIL OFL 1.1) next to the font files
- **Expo**: embed fonts at build time with the `expo-font` config plugin in `app.json`, or load at runtime with `useFonts`, keeping the splash screen up until they load
- **Android weights**: declare each weight in the `expo-font` plugin's `android.fonts` entry (`fontFamily` with `fontDefinitions` of `path` and `weight`) so `fontFamily` plus `fontWeight` resolves on Android. Without that, refer to each weight by its file's family name (for example `Geist-Bold`).
- **Tabular numbers**: `fontVariant: ['tabular-nums']`
- **Scaling**: keep `allowFontScaling` on. Cap extreme sizes with `maxFontSizeMultiplier` on dense layouts only.
- **Native-feeling exception**: an app that wants each platform's own look can use the system font (`System` on iOS, Roboto on Android) and accept that the platforms differ

## Surfaces and Depth

- **Shadows differ per OS**: iOS uses `shadowColor`, `shadowOpacity`, and `shadowRadius`, and Android uses `elevation`. `boxShadow` works on both under the New Architecture (outset shadows need Android 9+, inset Android 10+). Keep one shadow token and map it per platform.
- **Blur**: `expo-blur` (`BlurView`) for floating bars over scrolling content. `expo-glass-effect` (`GlassView`) gives Liquid Glass on iOS 26+ and falls back to a plain view elsewhere, so the design must work without it.
- **Corner radius**: the same radius scale on both platforms. Set `borderCurve: 'continuous'` on iOS for Apple-style corners.

## Foldables (iPhone Duo, Android Foldables)

The same tokens serve the folded and open screens. Only the layout widens, so a foldable needs no second theme.

- **Inset the content, not the background.** On iPhone Duo, a vertical rail of system bars takes an 84 pt inset on the left or right edge, depending on posture and Split View window. Pad the scroll view's content container with `react-native-safe-area-context`'s insets (`SafeAreaView edges={['left', 'right']}` inside a `ScrollView` with `contentInsetAdjustmentBehavior="automatic"`). Background colour and images still run edge to edge.
- **Add insets to spacing tokens, never replace them.** A floating button or toast sits at `right: insets.right + space.md`, not `right: space.md`. Horizontal carousels and full-bleed rows need their own end padding, or the last card hides under the rail.
- **Read both sides.** The rail follows the device's camera edge, not the reading direction, so RTL layouts read both `left` and `right` insets.
- **No hard-coded bar heights.** With native tabs, `insets.bottom` includes the tab bar only while it runs along the bottom. Use the insets rather than a fixed tab-bar height token.
- **Measure at render time.** Width changes when the device folds or enters Split View, so read `useWindowDimensions()` during render or let flex decide. A cached width leaves layouts at the wrong size.
- **Line grid gaps up with the fold.** An even column count alone does not keep cards off it: the rail inset on one side shifts the grid's midpoint away from a centred fold. Prefer a system container that places panes around the fold. For a custom grid, size the columns and gaps from the fold's position rather than from the column count.

## Actions and Icons

- Build one `Button` component that implements the button system (`rules/actions.md`), with `Pressable` pressed states and `android_ripple`
- One icon library on both platforms (Lucide, Phosphor, or `@expo/vector-icons` with a single set), or SF Symbols on iOS via `expo-symbols` paired with Material Symbols on Android when the app follows each OS

## A Consumer App Look in React Native and Expo

How the patterns in the rules translate into one Expo codebase. The look (canvas, ink, accent, type, mascot or signature visual) is shared; the chrome stays native on each OS.

- **Theme module with both modes.** One `theme.ts` exporting `light` and `dark` objects of the same shape, with the role tokens from `rules/color.md` (`canvas`, `surface`, `surfaceRaised`, `ink`, `inkSecondary`, `onInk`, `accent`, `onAccent`, status and verdict colours). A `useTheme()` hook picks one with `useColorScheme()`, and an override stored in settings wins over the system. Set `"userInterfaceStyle": "automatic"` in the app config so the system mode reaches the app.
- **Verdict colours as tokens**: one token per verdict state (`state.rest`, `state.ready`, …), each with a light and dark value and its text colour, next to the thresholds table (the `ux-psychology` skill's verdicts rule).
- **Fonts**: Geist and Geist Mono (or Inter and JetBrains Mono) embedded with the `expo-font` config plugin, with each weight declared for Android (see Fonts above). Numbers in Geist Mono or with `fontVariant: ['tabular-nums']`.
- **The ink pill**: one `Button` with `variant: 'ink' | 'accent' | 'tinted' | 'text'`. The ink variant uses `theme.ink` as fill and `theme.onInk` as label, so it inverts by itself in dark mode. Height 52–56, `borderRadius` half the height, `borderCurve: 'continuous'` on iOS, `Pressable` pressed state, `android_ripple`, and `expo-haptics` `impactAsync(ImpactFeedbackStyle.Light)` on the accent variant only.
- **Navigation chrome**: Expo Router's `NativeTabs` (`expo-router/native-tabs`) gives the floating Liquid Glass tab bar on iOS 26 and Material's on Android. The app's one frequent action goes in a trigger with `role="search"` (a separate round button on iOS 26) when it is search-like, or `NativeTabs.BottomAccessory` for a persistent control above the bar. Keep `minimizeBehavior` at its default unless the screen is a long reading view. Pass the accent through the tabs' tint, never a category colour.
- **Showcase screens** (onboarding, paywall, empty states): full-bleed `canvas` background, the headline in the display weight, the mascot or signature visual in the top half, the pill at the bottom inside `useSafeAreaInsets().bottom`. Use a `Stack` screen with `headerShown: false` and a native modal (`presentation: "modal"` or `"formSheet"`) for the paywall.
- **Mascot rendering**: the animation file through a state-machine runtime (`rive-react-native`), with a pose input set from the app state in one place; static poses as SVG through `react-native-svg` or as images through `expo-image`. Hide decorative poses from screen readers with `accessibilityElementsHidden` (iOS) and `importantForAccessibility="no-hide-descendants"` (Android).
- **Signature visual**: a component drawn with `react-native-svg` or `@shopify/react-native-skia`, animated with Reanimated shared values, with the final frame when `useReducedMotion()` is true. The same component renders the onboarding hero, the empty state, and the screenshot frames.
- **Widgets**: React Native views do not render in home-screen widgets. `expo-widgets` builds iOS and Android widgets (and iOS Live Activities) from `@expo/ui` SwiftUI and Jetpack Compose components, with no native code; otherwise use a native widget extension. Widgets show the verdict word and the score, in the same tokens.
- **Charts**: Victory Native XL (`victory-native`) draws with Skia: `CartesianChart` with `Bar` (`roundedCorners={{ topLeft, topRight }}`), `Line` (`strokeWidth`, `curveType`), and `Area` (`y0={chartBounds.bottom}`), each coloured from the chart tokens in `theme.ts` (`rules/charts.md`). Pass a Skia font from `useFont` to `axisOptions` in the app's type face, and set the grid and label colours from the theme. Rings and calendar grids are simpler drawn directly with Skia (`Path` with a round stroke cap) or `react-native-svg`.
- **Check the installed versions** of `expo-router`, `rive-react-native`, `victory-native`, and `@shopify/react-native-skia` before relying on an API; these packages change quickly.

## Flutter

- `ThemeData` with `ColorScheme` (seeded with `ColorScheme.fromSeed`, or set role by role), `TextTheme`, and component themes (`FilledButtonThemeData`, `CardThemeData`) carry the tokens
- Custom fonts in `pubspec.yaml`, with one family and weight entries. `FontFeature.tabularFigures()` for numbers.
- `ThemeExtension` for tokens Material has no role for (category colours, ink)
- Cupertino widgets or adaptive constructors where each OS's chrome should look native
