---
title: Colour
impact: HIGH
tags: palette, accent, neutrals, tokens, dark-mode, category-colours
---

**Rule**: Build the palette from tinted neutrals, an ink colour, and one accent. Spend the accent on what the user should notice first. Keep status and category colours separate from it.

**Evidence**: Pre-attentive processing research (Treisman and Gelade 1980; Healey and Enns 2012) shows a single distinct hue is found almost instantly, and that advantage collapses as more hues compete. WCAG 2.2 SC 1.4.1 and 1.4.3 set the floor for colour-only meaning and contrast.

### When Building

- **Neutrals carry the screen.** Backgrounds, surfaces, text, and dividers make up most of the pixels. Tint them slightly: toward the accent, or toward system content the app shows but cannot restyle (maps, photos, video). Pure `#FFFFFF` on pure grey looks unchosen.
- **Ink, not black.** Use a near-black slightly tinted toward the neutrals for text and dark buttons. Use off-white for text in dark mode.
- **One accent, under about 10% of the screen**: the primary action, the selected state, or the one thing that needs attention now. When everything is accented, nothing is.
- **Give the accent a few steps, not one value.** Generate a light-to-dark ramp of the accent hue and take a base step for the primary action, a darker step for hover and pressed, and a lighter one for links and tinted backgrounds. States that come from the same ramp stay recognisably the same colour, unlike opacity hacks or a second hue.
- **Category colours are content colours.** Colours that tell items apart (calendar categories, card faces, chart series, tags) appear only on the content: lines, chips, icon tiles at about 12–16% tint, or the item itself. They are never used for chrome, navigation, or selection.
- **Check token collisions.** When the accent is close to a category or status colour, a selected item reads as a category or an error. Use ink for selection and primary actions instead (`rules/actions.md`).
- **Status colours** (success, warning, error) have their own tokens and are used only for status, never as decoration.
- **Design dark mode as its own palette, not an inversion.** Build elevation from lightness steps (base → raised → raised further), and space them roughly twice as far apart as the light-mode surfaces: dark shades look closer together, so a mirrored light palette loses its separation. Raised surfaces are always lighter in dark mode. Move the accent to a lighter, slightly desaturated step of its ramp so it does not glow, and use off-white text, not pure white.
- **Pair the modes deliberately.** A tinted light canvas (the neutral nudged a few degrees toward the accent's hue, at very low saturation) and a near-black dark canvas (also tinted, not `#000`) make one product in two moods. Write both as the same named tokens, so components never check the mode:

  | Token | Light | Dark |
  |---|---|---|
  | `canvas` | tinted off-white | tinted near-black |
  | `surface` | white or a step lighter than canvas | a step lighter than canvas |
  | `surface-raised` | white with a soft shadow | another step lighter, no shadow |
  | `ink` | tinted near-black | off-white |
  | `ink-secondary` | ink at lower contrast | off-white at lower contrast |
  | `on-ink` | the canvas colour (text on an ink button) | the canvas colour |
  | `accent` | base step | a lighter, slightly desaturated step |
  | `on-accent` | ink or white, whichever passes contrast | the same check, again |

- **Design every screen in both modes.** Each screen in a mock-up, canvas, or preview set shows light and dark, not one hero screen in dark and the rest in light only. Apple asks that an app look good in both appearances, which people may switch while it runs (Auto changes them through the day), and a dark mode left until the build ships with unchecked contrast and surfaces. Only a product that is deliberately one mode (an immersive media viewer kept dark) skips this, and says so.
- **Follow the system mode.** On Apple platforms, offer no in-app appearance setting: Apple's guidelines advise against it, because people then have two settings to change and may think the app is broken when it ignores their system choice. On Android, where the platform's guidance recommends one, offer System default, Light, and Dark in settings. On the web, follow `prefers-color-scheme` and add a toggle only if the product's users ask for one. Showcase assets pick one mode per set (`references/store-assets.md`).
- **State-tinted hero areas are status, not decoration.** A daily-verdict screen may tint the area behind its big score with the state's colour: a soft radial glow or a gradient fading into the canvas over the top third of the screen, keyed to the verdict band. It stays within the status rule because it changes only when the state changes. Keep it to one screen (the home or verdict screen), at low saturation so the score and verdict word over it keep 4.5:1 for text and 3:1 for the score's large figures, built from the status ramps rather than the accent so it never reads as a selection, and cross-fading over about half a second when the band changes. The verdict word still carries the state (the `ux-psychology` skill's verdicts rule); in dark mode the glow is dimmer, not brighter. A warning-red glow on a bad day should be calm enough that the person is not alarmed before reading the word.
- **Colour comes from the content.** Artwork, photos, charts, and the user's data bring the colour. The interface around them stays neutral.
- **Name tokens by role** (`surface`, `ink`, `accent`, `category-3`), not by hue (`blue-500`), so the palette can change without renaming every use.

### When Auditing

- Three or more saturated hues competing on one screen
- The accent used on decoration, headers, and icons as well as actions
- A category colour also used for selection or the primary button
- Untinted `#FFF`, `#000`, and default greys throughout
- Screens designed in one mode only, or an in-app appearance setting on Apple platforms
- Dark mode made by inverting light mode (pure black surfaces, pure white text, unadjusted accent), or dark surfaces too close in lightness to tell apart
- One accent value for every state, with hover and pressed faked by opacity or a different hue
- Hex values hard-coded in components instead of tokens
- A state-tinted background that uses the accent, changes without the state changing, or drops text below contrast
- Contrast below WCAG AA (hand off to the `accessibility` skill)

### Incorrect

```css
.badge { background: #ec4899; }
.chip { background: #22c55e; }
.cta { background: #3b82f6; }
.selected { background: #22c55e; } /* also a category colour */
```

### Correct

```css
:root {
  --surface: oklch(97% 0.008 255);
  --ink: oklch(18% 0.02 255);
  --accent: oklch(62% 0.2 40);
  --category-3: oklch(65% 0.15 150);
}
.cta, .selected { background: var(--ink); color: var(--surface); }
.chip { background: color-mix(in oklch, var(--category-3) 14%, var(--surface)); }
```

### Why This Matters

Colour is the loudest tool in visual design and the easiest to overspend. A palette of tinted neutrals with one accent looks deliberate in every direction. When several hues are added without a reason, the primary action stops standing out and the app looks assembled from parts.

### Alternatives

A brand with an established multi-colour identity keeps it, and applies the same budget to each colour. Character-led products can carry two to four soft tints when each tint means something (mood, category, day). Data visualisation needs more hues than this. Use a tested categorical palette for charts, kept inside the chart. To build one, fix OKLCH lightness and chroma and step the hue about 25–30° per series, so no series looks brighter than the rest. Equal lightness means the series cannot be told apart by lightness alone, so pair colour with labels, markers, or patterns for colour-blind readers (WCAG 1.4.1).
