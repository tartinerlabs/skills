# Apple Platforms (SwiftUI, UIKit)

System controls are accessible by default — `Button`, `Toggle`, `Picker`, `Slider`, `NavigationLink`, `List` expose names, roles, and state to VoiceOver, Voice Control, Switch Control, and Full Keyboard Access. Most work is labelling custom views and images, grouping, and honouring user settings.

**Xcode MCP.** When Xcode's MCP server is connected, use it in preference to memory. Find its tools by what they do, since the prefix depends on how the server was registered, and open the project first (`XcodeListWorkspaces` or `XcodeOpenWorkspace`).

- `DocumentationSearch` searches Apple's accessibility documentation and the Human Interface Guidelines. Search it before naming an accessibility modifier or trait.
- `RenderPreview` renders a SwiftUI preview and the variants it offers, so you can check large text sizes and contrast on the real screen when the preview provides them.

Without the server, read Apple's documentation online and check in the Accessibility Inspector.

**Xcode's own skills.** When they are installed, run them for the per-view audit and the APIs they cover (in Claude Code, prefixed `xcode-integration:`): `accessibility-voiceover-specialist` for labels, traits, decorative images, grouping, custom actions and reading order; `accessibility-dynamic-type-specialist` for text styles, scaled metrics and layouts that adapt to large text; `accessibility-sufficient-contrast-specialist` for colour contrast (its ratios are the same in WCAG 2.2). This guide covers what they leave out.

## Beyond Labels and Traits (SwiftUI)

| Need | API |
|---|---|
| Extra usage hint (optional, brief) | `.accessibilityHint("Removes it from all devices")` |
| Current value | `.accessibilityValue("3 of 10")` |
| Heading level | `.accessibilityHeading(.h1)` |
| Custom view acting like a control | `.accessibilityRepresentation { Toggle(…) }` |
| Quick navigation in long content | `.accessibilityRotor(_:entries:)` |
| Voice Control names | `.accessibilityInputLabels(["Delete", "Remove"])` |

Icon-only buttons: `Button { … } label: { Label("Delete project", systemImage: "trash") }` with `.labelStyle(.iconOnly)` keeps the name.

## User Settings (environment values)

- `@Environment(\.accessibilityReduceMotion)` — swap large motion for fades
- `@Environment(\.accessibilityReduceTransparency)` — solid backgrounds instead of translucent materials
- `@Environment(\.accessibilityDifferentiateWithoutColor)` — add shapes or icons to colour-coded states
- `@Environment(\.colorSchemeContrast)` — `.increased` when Increase Contrast is on

## Touch Targets

- Minimum hit target 44×44 pt (`.contentShape(Rectangle())` and padding)

## Announcements

- iOS 17+: `AccessibilityNotification.Announcement("Saved").post()`
- UIKit / earlier: `UIAccessibility.post(notification: .announcement, argument: "Saved")`
- Screen changes: `UIAccessibility.post(notification: .screenChanged, argument: focusTarget)`

## UIKit Equivalents

`accessibilityHint`, `accessibilityValue`, and `UIAccessibility.isReduceMotionEnabled`; labels, traits, custom actions and Dynamic Type are in Xcode's skills above.

## Testing

1. **Accessibility Inspector** (Xcode → Open Developer Tool) — inspect elements and run its audit on a running app
2. **Automated audit in UI tests** (iOS 17+, XCUIAutomation): `try app.performAccessibilityAudit()` — fails on missing labels, small targets, contrast, clipped Dynamic Type, and more
3. **Manually** — VoiceOver through every primary flow; the largest accessibility text size; Reduce Motion, Increase Contrast, and Reduce Transparency on; Voice Control; Full Keyboard Access on iPad and Mac

## Accessibility Nutrition Labels

App Store product pages show which accessibility features an app supports, declared per device in App Store Connect under App Accessibility: VoiceOver, Voice Control, Larger Text, Dark Interface, Differentiate Without Color Alone, Sufficient Contrast, Reduced Motion, Captions, and Audio Descriptions. A feature counts only if users can complete all common tasks with it. Voluntary at first; Apple has said it will become required. Declare only what passes the manual checks above.
