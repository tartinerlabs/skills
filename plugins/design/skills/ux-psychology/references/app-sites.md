# Websites for Mobile Apps

How the rules apply to the website of an app that lives on the App Store or Google Play: its homepage, feature pages, pricing, and the support and legal pages the stores link to. A visitor here is deciding whether to install, or already has the app and needs help, a policy, or a way to delete their account. Load this alongside `references/landing-pages.md` for the persuasion and `references/web.md` for the platform.

## The Site Is the App's Front Door

The site has two audiences, and both arrive from somewhere specific: a search, a shared link, a review, a store listing's support link, or a link inside the app itself.

- **New visitors need one answer and one step**: what the app does for them, shown on the real app, and the way to get it on the device they are holding
- **Existing users need the service pages**: support, the privacy policy, terms, the changelog, account deletion. These are linked from the store listing and from the app's settings, so they must exist, load fast, and read in the app's own voice
- **The site describes the app as it is**: the same features, plans, and screens as the current release. A site that promises what the app does not do sends people to the store and then to a one-star review

## Carry the App's Identity, Not a Template

A visitor who installs should feel they arrived where the site promised. The site shares the app's identity: its tokens, type, voice, and mascot rule. It does not share a page template with other apps, and the app's own screens do not dictate the site's layout. Two apps by the same maker should be told apart from a glance at their homepages, the way their icons are.

- **Same tokens**: the canvas tint, ink, single accent, status colours, radii, and type families come from the app's token source, exported to CSS custom properties, not picked again by eye (the visual-design skill covers tokens per platform)
- **Same type**: the app's display and body families as web fonts when their licences allow it. A platform system font (Apple's are licensed for Apple platforms only) or a font without web rights becomes a system font stack or an open-licence match of the same shape; keep numerals in the same tabular style the app uses for scores and figures
- **Same buttons**: if the app's primary action is an ink pill, the site's is too. The store badges are not restyled to match (see below), so the site's own buttons carry the look
- **Light and dark follow the system**, as the app does, with the same pairs of values. A site that is always dark for an app that is light by default shows people a different product
- **The mascot appears only if the app has one**, in the same poses and the same moments it has in the app (`rules/mascots.md`). An app without a mascot does not gain one on its website; its hero is the product's own screen or content
- **Same voice**: headings and microcopy sound like the app's onboarding and empty states (`rules/microcopy.md`)
- **Motion matches too**: the same easing and pace as the app's transitions, and none at all under `prefers-reduced-motion`
- **The volume goes up**: a homepage is a showcase surface, like onboarding and store art, so it carries the direction louder than the app's daily screens (the visual-design skill's showcase rule). Bigger type, a bolder use of the accent, and more space than any screen in the app, all from the same tokens

## Pick a Direction for Each App

The visual-design skill settles one direction per product (Restrained, Product showcase, Character-led, Editorial, or the product's own). The site follows its app's direction, so a maker's sites differ because their apps differ. Choose the composition from what the app does and who it is for, not from the last site you built.

| The app's direction | A homepage that fits it |
|------|------|
| **Product showcase**: the app's screen is the attraction | The real screen large, in or out of a device frame; screens cropped to the one moment that matters; sections that each show one feature working |
| **Character-led**: a mascot carries the bad news and the wins | The mascot in a scene from the app's world, speaking in the app's voice; the screen supports it rather than leads |
| **Restrained**: trust, precision, privacy, a quick utility | Type and whitespace lead; one calm screenshot or none above the fold; the proof (security, accuracy, what is never collected) moved up the page |
| **Editorial**: content or craft is the product | The content itself at poster scale (a recipe, a route, a photo), with the app as the way to get more of it; long-form sections rather than feature cards |
| **The answer is a number or a verdict** (a score, a balance, a days-left count) | The answer itself as the headline, set in the app's numerals at display size, with the screen that produced it beside or below |

These are starting points, not a fixed list. Then take the rest from the subject: a sleep app's page can be dark by default if the app is; a travel app can open on a map; a finance tool can lead with a figure.

- **Vary the structure, not only the colours**: hero composition, section order, the shape of the feature sections, and where proof sits all follow this app's audience and doubts (`references/landing-pages.md`, Order Sections by the Visitor's Questions). Swapping the accent on one shared layout produces the sameness this guide avoids
- **Share the plumbing, not the page**: across a maker's apps, the footer structure, the legal and support pages, the badge component, and the install logic can be one shared kit. The homepage and feature pages are designed per app
- **Check it like a direction**: put this site next to the maker's other app sites and the category's leaders. If the layout could take another app's name and screenshots with no other change, it is a template; revise the hero and at least one section until it could only be this app (the visual-design skill's check for defaults)

## The Hero Shows the Real App

Whatever the composition, the first screenful shows something real from the app: its core screen, the answer it gives, its mascot in its own moment, or the content it produces. The direction (above) decides which, and how big.

- **Real captures, not mock-ups**: reuse the store screenshot captures and their seeded demo data, so the site, the store listing, and the app match (the visual-design skill's store asset guide covers capture and seeding)
- **One moment, not a tour**: whether in a device frame, cropped to one card, or set as type, the hero shows one thing the app does. A fanned stack of five phones shows that the app has screens, not what it does
- **A device frame is a choice, not a default**: it says "this is an app" at a glance, which helps a showcase page; a Restrained or Editorial page may show the content without one. When a frame is used, match it to the visitor's platform
- **A short loop of the real interaction** can replace the still: muted, no sound needed to follow it, under about 10 seconds, with a pause control, and a still frame under reduced motion (WCAG 2.2.2 requires pausing anything that moves for more than 5 seconds)
- **The hero still loads first**: an image or poster frame in the initial HTML, never lazy-loaded (`references/landing-pages.md`, Load the Hero First)

## One Way to Install, on the Right Device

The call to action is the store, and which store depends on the device.

- **Show only the stores the app is in.** An app on one platform shows one badge, and a visitor on the other platform gets an honest line instead ("Not on Android yet", with a waitlist if one is planned), never a badge to a listing that does not exist
- **On iPhone, the App Store badge; on Android, the Google Play badge.** When the app is on both, detect the platform to order or highlight the right badge, but keep the other reachable: platform detection is a guess, and people send links to friends on other phones
- **On desktop, every available badge and a QR code** that opens one smart link (a page on the site that sends each phone to its own store, or to the not-yet line). A desktop visitor cannot install from the desktop, so the QR code is the shortest path to the phone
- **Link each badge straight to its store listing**, with no interstitial, sign-up form, or email gate in between
- **One install action, repeated** at the hero, after the proof, and at the end. Not "Download", "Get started", "Try free", and "Sign up" as four different buttons for the same thing (`rules/hicks-law.md`)
- **Before launch, collect interest honestly**: the pre-order badge on the App Store, pre-registration on Google Play, or a waitlist that says when it will email. Swap to the download badge everywhere on release day

### The Store Badges

Both stores license their badges with rules, and a modified badge reads as a fake one.

- **Official artwork only**, downloaded from Apple's App Store marketing resources and Google Play's badge generator; never redrawn, recoloured, tilted, animated, or rebuilt in CSS
- **Clear space of a quarter of the badge's height** on every side, for both badges
- **Apple: one App Store badge per layout**, in a supporting position to the main message rather than as the dominant artwork
- **Google Play: the same size as, or larger than, other store badges** beside it. In practice, set both badges to the same height
- **Localised badges** that match the page's language. Apple translates "Download on the" but never "App Store"; don't make your own translation
- **Check the current guidelines** before shipping: the rules and artwork change, and old badges must be replaced

### The Smart App Banner

On iPhone and iPad, Safari can show a system banner at the top of the page that offers the app, or opens it if installed.

- **Add one `meta` tag** in the `head`: `<meta name="apple-itunes-app" content="app-id=…, app-argument=…">`. `app-id` is the app's Apple ID from App Store Connect; `app-argument` is an optional URL that tells the installed app where to open, so a person reading a shared item lands on the same item in the app
- **Prefer it to a custom "Get the app" bar** on iOS: it is the system's own control, people recognise it, and it closes for good when dismissed
- **Never stack a second prompt on top**, such as a modal or a sticky bar saying the same thing
- **It does not show inside a frame or in the iOS Simulator**; test on a device
- **Android has no system equivalent.** At most, a small inline link or a dismissible bar that stays dismissed. A full-screen "open in the app" wall blocks the page the person came for

## Links That Open the App

Any page that matches something in the app (a shared result, a profile, an invite, a help article the app also shows) should open in the app when it is installed and stay a working web page when it is not.

- **Apple universal links**: an `apple-app-site-association` file (no extension) at `https://<domain>/.well-known/apple-app-site-association`, served over HTTPS with a valid certificate and no redirects, listing the app's IDs and the paths it handles under `applinks`. Each subdomain needs its own file and its own entry in the app's associated domains. Apple's CDN fetches the file, so changes can take a day to reach devices
- **Android App Links**: an intent filter with `autoVerify` in the app, and a Digital Asset Links file at `https://<host>/.well-known/assetlinks.json` on every host the filter lists. Android 14 and lower verify by scheme and host only and ignore path rules in the file
- **The web page behind the link is still a page**: the shared result, readable, with the install action beside it. Never a blank redirect page or a "you need the app" dead end
- **Exclude pages the app should not take**: the privacy policy, terms, and account-deletion pages always open in the browser, where a person who deleted the app can still reach them

## Pages the Stores and People Need

These pages are linked from the store listing and from the app's settings. Write them for the person who needs them, in the same plain voice as the app (`references/settings.md`).

- **Privacy policy**: App Review requires every app to link its privacy policy both in the App Store Connect metadata and inside the app, where it is easy to find; Google Play asks for one in the Play Console. Say what the app collects, why, where it goes, how long it is kept, and how to get it deleted, in that order, in plain words first and legal terms after
- **Account deletion on the web**: if people can create an account, Google Play requires a web page where they can request deletion without reinstalling the app. Say what is deleted, what is kept and for how long, and whether a subscription must be cancelled first (and how)
- **Support**: how to get help, what to include (app version, device), the answers to the five most common questions, and a contact that a person reads. App Store Connect requires a support URL for every app, so the store listing's support link lands here
- **Terms**: Apple requires an app with auto-renewing subscriptions to link its terms of use and privacy policy both in the app (the paywall is the usual place) and in the App Store metadata, so the site hosts the terms at a stable URL. Keep them current with the plans the app sells
- **Changelog**: what changed in each release, in the same words as the store's release notes, newest first
- **Press kit**: icon, screenshots in light and dark, the preview video, a short description, and the mascot's poses if it has one (the visual-design skill's store asset guide)
- **Same footer as the app's settings**: the legal entity, the not-advice line if the app shows figures people might act on (`rules/verdicts.md`), and links to every page above

## Pricing on the Site

If the site shows prices, they match the in-app paywall exactly: the same plans, the same trial length, the same renewal terms (`references/paywalls.md`).

- **Store prices vary by region and change with tax and currency updates**: show prices that come from the same source as the app, or say "from" with the region, rather than a hard-coded figure that drifts
- **State the trial and renewal terms beside the price**, as the paywall does: when the charge happens, how much, and how to cancel
- **No plan, discount, or free tier the app does not offer**, and no offer whose end date is not real (`rules/deceptive-patterns.md`)

## Proof

- **The store rating with its count**, taken from the store and kept current, not rounded up or frozen at a good week
- **Real reviews, attributed** to the reviewer's store name, quoted as written (`rules/social-proof.md`)
- **Featuring and awards only when real**, using the store's own artwork and naming the date or edition
- **Press quotes linked to the article**

## Sharing and Previews

Pages get shared more than they get visited directly. Every page, and every page behind a universal link, needs a title, a description, and a preview image in the app's look (the `link-previews` skill, when installed).

## Platform Implementation

- **One token source for app and site**: export the app's tokens (JSON, a design-token file, or the Expo app's theme module) to CSS custom properties at build time, so a colour change lands in both
- **Static files under `/.well-known/`**: most web frameworks serve a public folder as-is. Check that the host does not redirect, rewrite, or add an extension, and that both files return 200 over HTTPS
- **Expo**: universal links use `ios.associatedDomains` in app config (`applinks:<domain>`, no protocol) and App Links use `android.intentFilters` with `autoVerify: true`; both need a new native build
- **SwiftUI and Compose apps**: the associated domains capability in Xcode, and the intent filter in the Android manifest

## When Auditing

- A site in a different palette, type, or button style from the app, or a mascot on the site that the app does not have (or the reverse)
- Several apps by the same maker on the same homepage layout with only the colours and screenshots swapped, or a composition that ignores the app's direction (a phone-in-hand hero for an app whose answer is a single number)
- A hero showing drawings, a stack of phones, or a screen the app no longer has
- Store badges redrawn, recoloured, animated, translated by hand, crowded, or out of date
- A store the app is in left without a badge, a badge for a store it is not in, or badges that link to a sign-up form first; no QR code or phone path on desktop
- A custom "get the app" modal on iOS instead of, or on top of, the Smart App Banner; a full-screen app wall on Android
- Shared links that open a blank page or a "get the app" dead end when the app is not installed
- No privacy policy, support page, or web account-deletion page, or ones that only open inside the app
- Prices, plans, or trial terms that differ from the in-app paywall
- A rating, review, or award that cannot be traced to the store or the source
- Pages with no link preview, or previews in a different look from the app

## Neighbouring Skills

This guide decides what an app's website must hold and how it hands people to the app. When installed, defer to:

- a **copywriting or conversion skill** for the wording of headlines and calls to action
- the **visual-design** skill for the tokens, the type, and the store and press assets the site reuses
- the **link-previews** skill for titles, descriptions, and preview images
- the **accessibility** skill for the motion, contrast, and keyboard behaviour of the hero and the badges
- the stores' own marketing and policy pages for the current badge rules and required URLs
