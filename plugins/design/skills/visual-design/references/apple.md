# Apple Platforms (SwiftUI, UIKit, AppKit)

Apple's system colours, text styles, and materials already adapt to light and dark mode, accessibility settings, and new OS designs. Customise on top of them: put the direction in a few asset-catalog colours, a display treatment, and the content. Leave the system chrome alone.

**Xcode MCP.** When Xcode's MCP server is connected, use it in preference to memory. Find its tools by what they do, since the prefix depends on how the server was registered, and open the project first (`XcodeListWorkspaces` or `XcodeOpenWorkspace`).

- `DocumentationSearch` searches Apple's developer documentation and the Human Interface Guidelines. Search it before naming a colour, material, text style or modifier, since each OS release adds and renames them.
- `RenderPreview` renders a SwiftUI preview and the variants it offers, so you judge the real screen rather than the code.

Without the server, read Apple's documentation and the HIG online.

## Colour

- **Colour sets in the asset catalog** with Any and Dark appearances (and High Contrast variants where needed). Xcode generates `Color.ink`, `Color.surface`, and so on from them.
- **`AccentColor`** in the asset catalog, or `.tint()` on the root view, sets the app-wide accent. System controls pick it up.
- **Neutrals**: a tinted canvas can replace `systemGroupedBackground`. Keep the system's dark-mode logic: elevation through lighter steps, as the system's base (`#000000`), secondary (`#1C1C1E`), and tertiary (`#2C2C2E`) grouped backgrounds do.
- **Semantic system colours** (`.primary`, `.secondary`, `Color(.label)`, `Color(.separator)`) for text and dividers, unless the direction needs a tinted ink
- **Category colours** belong on content (list row icons, chips, card faces), never on navigation bars or tab bars

## Type

- **Text styles** (`.largeTitle`, `.title`, `.headline`, `.body`, `.caption`) so Dynamic Type works. Change the weight or design, not the size: `.font(.largeTitle.bold())` and `.font(.system(.largeTitle, weight: .heavy))`.
- **Screen titles**: the navigation bar's large title, or `.largeTitle.bold()` for a custom header. `.headline` is a 17pt label style, not a title.
- **SF Pro as the display face.** Use Heavy or Black weights and a width (below) for a distinct headline without shipping a font.
- **Leave tracking alone.** SF Pro applies size-specific tracking automatically. Manual `.tracking()` is for all-caps labels only.
- `.monospacedDigit()` for counters, prices, and timers. Use `.contentTransition(.numericText())` when they change.
- **Custom fonts** scale with `.custom("Name", size: 17, relativeTo: .body)` (SwiftUI) or `UIFontMetrics` (UIKit)

### Choosing the system face

The system font has four settings that combine: design, width, weight, and the text style that sets the size. Choose the design once for the whole app, set it on the root view (`.fontDesign(.rounded)`) so every text style inherits it, and keep width and the heaviest weights for the display role.

| Design | Face | Tone | Use it for |
|---|---|---|---|
| `.default` | SF Pro | Neutral, precise, serious | Finance, security, health records, productivity and data tools; Restrained and Product showcase directions |
| `.rounded` | SF Pro Rounded | Friendly, soft, approachable | Consumer, habit, wellbeing, fitness, family and casual-game apps; Character-led, with or without a mascot |
| `.serif` | New York | Editorial, literary, calm | Reading, journaling, news, recipes and books; Editorial. Keep controls and small labels in SF Pro |
| `.monospaced` | SF Mono | Technical, exact | A numeric or code role only (timecodes, IDs, code), never the whole app. For aligned numbers alone, `.monospacedDigit()` is enough |

| Width (`.fontWidth`) | Use it for |
|---|---|
| `.standard` | All body text and most UI |
| `.expanded` | Hero headlines, onboarding titles and big numbers that should feel confident. Display sizes only |
| `.condensed` | Long titles or numbers in tight space: widgets, complications, table headers |
| `.compressed` | Very large numerals in a narrow space, such as a scoreboard. Rarely |

| Weight | Use it for |
|---|---|
| `.regular` | Body text |
| `.medium`, `.semibold` | Labels, buttons and emphasis inside body text |
| `.bold` | Titles and screen headers |
| `.heavy`, `.black` | One display role: hero numbers and big headlines |
| `.light`, `.thin`, `.ultraLight` | Large display numbers only, never at text sizes, where they lose legibility |

- **One design per app.** Mixing rounded and default text styles reads as two products. Monospaced as a separate numeric role is the exception.
- **Rounded and New York cover fewer scripts** than SF Pro. Check the app's languages; the system falls back to the default design where a script is missing.
- Search `DocumentationSearch` for `Font.Design` and `Font.Width` before naming a new case, since OS releases add them.

## Surfaces

- **System containers first**: `List` with `.insetGrouped`, `Form`, `GroupBox`. They are the platform's card system.
- **Materials** (`.regularMaterial`, `.thinMaterial`) for custom floating elements over scrolling content
- **Liquid Glass** (OS 26) belongs on the navigation layer: system bars, tab bars, toolbars, and sheets get it automatically. For custom floating controls use `.glassEffect()`. Never put glass on scrolling content or on cards in a list.
- **`TabView` as Apple ships it.** Keep the default tab bar: no custom background, selection colour, icon sizing, or hand-drawn replacement. The selected tab already takes the app's `AccentColor`, and SF Symbols switch to their filled variant on their own. The ink-for-selection advice in `rules/actions.md` is for the app's own controls, not the system tab bar.
- **One extra action beside the tabs**: from iOS 26 the system tab bar floats over content on its own. Set the app's main action apart with a search-role tab (`Tab(role: .search)`), which the system draws as a separate round button, when the action is search-like, or with `.tabViewBottomAccessory` for a persistent control above the bar. Do not draw a custom bar to get a round button.
- **Corner radii**: `.clipShape(.rect(cornerRadius: 20, style: .continuous))` for Apple's continuous corners. For nested corners, use `ConcentricRectangle` or `ContainerRelativeShape` inside a container that sets `.containerShape(_:)`, so inner corners follow the container's radius.
- **Shadows**: one soft `.shadow(color: .black.opacity(0.08), radius: 16, y: 8)` style at most. Use none in dark mode.

## Actions

- `.buttonStyle(.borderedProminent)` with `.tint()` and `.buttonBorderShape(.capsule)` gives a branded primary that keeps system pressed, disabled, and accessibility behaviour
- `.controlSize(.large)` for bottom-pinned primaries on phones
- Alerts, confirmation dialogs, and menus keep system styling

## Icons and Imagery

- **SF Symbols** in one rendering mode per context (`.monochrome`, `.hierarchical`, `.palette`). Symbols match the weight of adjacent text automatically.
- **Symbol effects** (`.symbolEffect`) for small state changes, sparingly
- **Widgets, Live Activities, and App Store screenshots** are showcase surfaces: use the signature visual and the direction at full volume

## Charts

- **Swift Charts** for every chart that is not a ring or a calendar grid. Map the chart tokens (`rules/charts.md`) with `.foregroundStyle(_:)` per mark, or `.chartForegroundStyleScale(_:)` when categories are the point.
- **Bars**: `BarMark` with `.cornerRadius(_:style:)`; **lines**: `LineMark` with `.lineStyle(StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))` and `.interpolationMethod(.monotone)` for continuous data; **areas** under one line with `AreaMark` and a `LinearGradient` fading to clear.
- **Bands and goals**: `RectangleMark(yStart:yEnd:)` in the band token for a fixed range across the plot, `AreaMark(x:yStart:yEnd:)` for a band that follows the data, `RuleMark(y:)` with a dashed `StrokeStyle` for the goal.
- **Quiet axes**: `.chartYAxis { AxisMarks(position: .trailing, values: .automatic(desiredCount: 3)) { AxisGridLine(); AxisValueLabel() } }`, and `.chartXAxis` with only the labels that place the data. Set the label font and colour from the type scale with `.font(_:)` and `.foregroundStyle(_:)` on `AxisValueLabel`.
- **Rings** drawn with `Circle().trim(from:to:)` and `.stroke(style: StrokeStyle(lineWidth:, lineCap: .round))` over a track circle; donuts with two or three parts as `SectorMark(angle:innerRadius:angularInset:)`.

## Platform Notes

- **iPad and Mac**: the same tokens with more whitespace. Use sidebars (`NavigationSplitView`), not a stretched phone layout.
- **watchOS**: black background, the accent on one element, large numerals
- **visionOS**: glass windows are the surface. Content colour, not window colour, carries the direction.
- **tvOS**: focus effects are the selection state, so let the system draw them
