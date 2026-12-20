# Apple Platforms (Swift, SwiftUI, UIKit)

Foundation and SwiftUI localise by default: string literals in SwiftUI views are `LocalizedStringKey`s, and `FormatStyle` follows the user's locale, calendar, and clock settings. Most work is routing the remaining strings through the catalog and removing hand-written formats.

**Xcode's own skills.** When they are installed, load `localization` (`xcode-integration:localization` in Claude Code) for the string APIs, String Catalogs and their tables, plurals, translator comments, package bundles, `FormatStyle` formatting, sorting and searching, and right-to-left layout, and follow its advice on existing `.strings` files. Translating a catalog through Xcode's MCP server goes through `translation-coordinator`. This guide covers what they leave out. Without them, read Apple's documentation for those APIs and apply the checks in `SKILL.md`.

## Strings Outside the Code

- **Accessibility**: `.accessibilityLabel("Delete trip")`, hints, values, and `.accessibilityAction(named: "Archive")` take localisable keys like `Text`
- **Notifications**: local notification content uses `String(localized:)` or, to localise on the receiving device, `NSString.localizedUserNotificationString(forKey:arguments:)`; remote ones use `loc-key`/`loc-args`
- **Info.plist strings** (permission prompts like `NSLocationWhenInUseUsageDescription`) go in `InfoPlist.xcstrings`

## Time Zones

- `Date` is an absolute instant — keep persisting it as is. Add a `timeZoneIdentifier: String` (e.g. `TimeZone.current.identifier` at record time, or the zone of a reverse-geocoded coordinate — `MKMapItem.timeZone`, or `CLPlacemark.timeZone` on older targets) alongside place-bound events
- **Formatting in the event's zone**: `var style = Date.FormatStyle(date: .abbreviated, time: .shortened); style.timeZone = event.timeZone`
- **SwiftData / Core Data**: a new optional attribute is a lightweight migration; existing rows get `nil` and fall back to the device zone. Propose it — don't add it without approval
- **Grouping by day**: `var cal = Calendar(identifier: .gregorian)` is wrong for non-Gregorian users — use `Calendar.current` and set `cal.timeZone = eventZone`, then `cal.startOfDay(for:)` or `cal.dateComponents([.year, .month, .day], from:)`
- **Arithmetic**: `cal.date(byAdding: .day, value: 1, to: date)`, `cal.dateInterval(of: .day, for:)` — DST-safe; never `addingTimeInterval(86_400)`
- **Event-local vs device-local**: when they differ, show the zone with `.timeZone(.genericLocation)` or an offset

## Validation

- **Scheme → Run → Options**: App Language **Double-Length Pseudolanguage**, **Right-to-Left Pseudolanguage**, **Accented Pseudolanguage**, and **Bounded String Pseudolanguage** (exposes truncation); App Region to test formats. Under Localization Debugging, **Show non-localized strings** renders text that bypasses the catalog in all caps
- **Xcode Previews**: `.environment(\.locale, Locale(identifier: "de_DE"))`, `.environment(\.layoutDirection, .rightToLeft)`, `.dynamicTypeSize(.accessibility5)`
- **Build settings**: `LOCALIZATION_PREFERS_STRING_CATALOGS = YES` so localization exports produce String Catalogs
- **Tests (Swift Testing / XCTest)**: pass `Locale(identifier:)`, `TimeZone(identifier:)!`, and a `Calendar` explicitly — `.formatted(.dateTime.locale(locale))`, `style.timeZone = zone`. Don't depend on the simulator's region
