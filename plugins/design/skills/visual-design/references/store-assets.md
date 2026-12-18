# Store and Showcase Assets

How the visual direction carries into everything people see before they open the app: App Store and Google Play screenshots, preview videos, custom product pages, in-app event and promotional media, featuring and award submissions, and social and press kits. Load it for any of those, whatever the app's stack: the assets are images and videos, so React Native and Expo, native Apple, and Android apps make them the same way.

Store assets are showcase screens at their loudest (`SKILL.md`, step 3). They use the same tokens, type, imagery mode, and voice as onboarding, so the store listing and the first minute in the app feel like one product.

**Sizes and limits change.** The figures below were checked against the App Store Connect and Play Console help pages in December 2026. Check the current pages before exporting: App Store Connect's "Screenshot specifications" and "App preview specifications", and Play Console's "Add preview assets to showcase your app".

## One Imagery Mode, Two Routes

Decide the route once, from the product's mascot decision (the `ux-psychology` skill's mascot rule, when installed), and use it on every asset below.

| Asset | Mascot route | No-mascot route |
|---|---|---|
| First screenshot | The mascot in its welcome or good-news pose next to the core screen | The signature visual large (the map, the chart, the stack of items), with the core screen |
| Later screenshots | The mascot small, in the pose that matches each screen's state | The signature visual cropped or zoomed to the feature shown |
| Preview video opening | The mascot reacting to the core action | The signature visual building itself (a chart drawing, a map filling in) |
| In-app event card | The mascot in a pose made for the event, no words | The signature visual dressed for the event (seasonal colours, the event's subject), no words |
| Featuring and award art | Hero artwork of the mascot in the app's world | Hero artwork of the signature visual, larger and richer than in the app |
| Social and press kit | The pose sheet, the icon, and the screenshots | The signature visual, the icon, and the screenshots |
| App icon | The mascot only when the character is the brand | The product mark |

**Never mix.** A mascot in the screenshots and not in the app, or the reverse, makes the listing look like a different product.

## Screenshots

### The Set

People decide from the first two or three screenshots, often without swiping (the store shows them in search results). Plan the set as a short story, not a feature list:

1. **The promise**: the core screen with the verdict or result the person will get, and the headline that names the outcome. This frame must work alone.
2. **How it works**: the one idea the app is built on (the concept from onboarding).
3. **The daily screen**: home with plausible data and its verdict.
4. **Two or three key features**, one per screenshot.
5. **Proof or personality**: a milestone, the summary, the widget set, or a real award.
6. **The offer, if any**: what the paid plan adds, shown, not listed. Never a price that can go out of date.

Five to eight screenshots is enough for most apps. Every one shows the real app.

### Each Screenshot

- **One idea per screenshot**, with a headline of two to six words in the display type, at the top. The headline says what the person gets ("Know when to rest"), not the feature name ("Readiness score").
- **The real interface**, captured from the app with plausible data, never a drawing of it. Showcase treatments are fine: the screen tilted, cropped to the part that matters, scaled up, or overlapping a second screen.
- **Canvas from the tokens**: the tinted canvas (or the dark one) the app uses, the accent only where the app uses it.
- **Device frames optional.** A frameless screen with the app's own radius reads as modern and leaves more room; a frame helps when the screen alone could be mistaken for a website. Pick one and use it on the whole set.
- **Readable at thumbnail size.** Headline type large enough to read when the screenshot is a quarter of the phone screen in search results. Check by viewing the set at that size.
- **Light or dark, one per set.** Pick the mode that shows the product best; a dark set stands out on the store's light pages. Consider a second set in the other mode for a custom product page.
- **Status bar clean**: a full battery, signal, and a fixed time such as 9:41, with no notification icons.
- **No invented ratings, quotes, or awards.** Only real recognition, attributed.
- **Localise** headlines and the data in the screens for every language the app supports.

### Sizes (checked December 2026)

**App Store, iPhone**
- **Format**: up to 10 screenshots per device size, `.png`, `.jpg`, or `.jpeg`.
- **Size**: 6.9-inch at 1320 × 2868 (portrait) or 2868 × 1320 (landscape).
- **Minimum**: only one iPhone size (6.9-inch or 6.5-inch) is required, and smaller sizes scale from it.
- **Other devices**: iPad, Mac, Apple Watch, and foldable iPhone each have their own size groups in the specifications page.

**Google Play, phone**
- **Format**: 2 to 8 screenshots, PNG or JPEG, up to 8 MB each, with each side between 320 and 3,840 px.
- **Foldables**: 3 to 8 dedicated screenshots, with each side 960 to 3,840 px.
- **Feature graphic**: 1024 × 500, JPEG or 24-bit PNG without alpha. It is required, and it is the cover of the preview video. Google advises against repeating the app icon in it, against device images, and against Play badges; keep the important part centred.

## Preview Videos

- **The first seconds decide.** Open on the core action already happening: the verdict appearing, the map filling in, the mascot reacting. No logo intro, no splash screen.
- **Previews play muted.** Every point is made by the picture and short captions in the app's display type. Sound is a bonus.
- **Show the real app** recorded on device or simulator, with plausible data. Edits, zooms, and captions on top are fine. App Review rejects previews built mainly from footage that is not the app.
- **Loop cleanly**: end on a frame that works as a poster and does not jar when the video restarts.
- **Pick the poster frame** on purpose, since it shows before the video plays.
- **App Store**: 15 to 30 seconds, `.mov`, `.m4v`, or `.mp4` (H.264, or ProRes 422 HQ as `.mov`), up to 500 MB. Export at the accepted preview resolution for the size, not the device resolution: for 6.9-inch, 886 × 1920 portrait. Up to three previews per size, and previews always appear before screenshots.
- **Google Play**: a YouTube link, with the feature graphic as its cover. Keep it short and lead with the product.
- **Recording**: `xcrun simctl io booted recordVideo` for an iOS simulator, `adb shell screenrecord` for Android, or the device's own screen recording. For React Native and Expo, record a development or preview build with seeded demo data (see Making the Assets below).

## Custom Product Pages and Store Listing Experiments

- **App Store custom product pages** (up to 70 per app, each reviewed by Apple) let a campaign link to a listing with its own screenshots, previews, and promotional text. Make one per audience or use case, each leading with the screen that audience cares about, in the same direction as the main listing.
- **Google Play custom store listings and store listing experiments** do the same for audiences and A/B tests of graphics.
- **Test one change at a time**: the first screenshot's headline, the first screenshot's screen, or light against dark. Judge by conversion over a full week.

## In-App Event Media

- **The event card image and video carry no words or logos**: App Review rejects text, logos, borders, and gradients in event media. The picture alone says what the event is.
- **Show the event in the app's own imagery**: the mascot in an event pose, or the signature visual dressed for the occasion (the event's subject, seasonal colour from the palette's accent ramp, not a new palette).
- **Keep the subject in the safe centre** so the card's cropping and the name and short description over it never cover it.
- The `apple-featuring` skill, when installed, covers event metadata, timing, and the badge types.

## Featuring and Award Submissions

- **Editors look for craft and a cohesive theme.** Submit art that could run as is: a hero image of the mascot or signature visual in the app's style, the icon at large size, and a short video.
- **Keep layered source files** (the mascot's pose sheet, the signature visual's vector source) so the art can be recut for other sizes on request.
- The `apple-featuring` skill, when installed, covers the nomination form and its timing.

## Social and Press Kit

- A folder or page with: the icon at large sizes, the screenshot set in light and dark, the preview video, hero art, the mascot's pose sheet (if any), and a short product description.
- Same tokens, same type, same imagery mode. Open Graph and link-preview images follow the same rules (the `link-previews` skill, when installed).

## Making the Assets

Build the screenshots from the app, not from a design file, so they stay true to the product and are cheap to regenerate after a redesign.

- **Seed demo data**: a launch argument, environment variable, or build profile that fills the app with plausible content and a fixed date. In Expo, a dedicated EAS build profile that sets an `EXPO_PUBLIC_` variable (for example `EXPO_PUBLIC_APP_DEMO=1`), read in app code as `process.env.EXPO_PUBLIC_APP_DEMO` (variables without the prefix stay build-only unless passed through app config); in native apps, a launch argument read at start.
- **Capture automatically**: Maestro flows work for React Native, Expo, and native apps alike; Xcode UI tests with `XCUIScreen` screenshots or fastlane `snapshot` for native iOS; fastlane `screengrab` for native Android. One capture per device size and language.
- **Compose the frames** (headline, canvas, tilt, device frame) with a script or template from the captures, so every screenshot in the set uses the same layout. Remotion or a design tool with templates works for both screenshots and preview videos.
- **Keep a checklist per release**: screenshots still match the current app, previews show the current interface, event media is scheduled, and nothing shows a price or date that will go out of date.

## When Auditing

- Screenshots that list features over stock imagery or drawings of the app instead of the real interface
- A first screenshot that does not work alone, or a set that shows the settings screen before the core screen
- Headlines unreadable at thumbnail size, or naming features instead of outcomes
- Mixed light and dark, mixed device frames, or mixed headline styles in one set
- A mascot in the store media and not in the app, or the reverse
- Placeholder data, empty states, or "John Doe" in showcase screens
- A preview that opens on a logo or splash screen, or needs sound to make sense
- Event media with text, logos, borders, or gradients
- Sizes or counts taken from memory without checking the current specifications
