---
title: Imagery
impact: MEDIUM
tags: hero, illustration, mascot, onboarding, empty-states, store-assets
---

**Rule**: Make the product's own content the signature visual (its data, artwork, map, or real interface) and draw it the same way everywhere. When illustration is needed, use one imagery mode in one style.

**Evidence**: Studies of product pages and onboarding (Nielsen Norman Group on decorative versus informative images) find that users ignore generic stock imagery and look closely at images that show the actual product or content. A consistent visual style is also what makes a brand recognisable from a single screenshot.

### When Building

- **Find the signature visual.** Every product has something only it can show: a route on a map, a balance trend, a week of meals, the album art of a playlist, a chart of the user's sleep. Use it as the hero on onboarding, empty states, widgets, and store assets.
- **Real interface pieces beat illustrations of the interface.** For showcase screens, use actual components (rotated, overlapping, scaled) rendered with real-looking data, not a drawing of a phone.
- **One imagery mode per product**: real UI pieces, photography, flat illustration, 3D, or a mascot. Mixing modes looks assembled.
- **A mascot is a product decision, not a style.** Use one only when the subject calls for it (the `ux-psychology` skill's mascot rule, when installed). Without one, the signature visual fills the welcome, success, and empty states a character would have.
- **A mascot is a set of states, not one sticker.** Give it a pose for welcome, success, empty, error, and waiting at minimum, all drawn by the same hand, plus the showcase poses its store media needs.
- **Empty states show the content to come**: a faded example of the filled screen or the signature visual, with the action that fills it.
- **Placeholder data looks real.** Use plausible names, dates, and amounts in showcase imagery, not "Lorem ipsum", "$0.00", or "John Doe".
- **Controls over images work on any image.** A bookmark or like button on a photo gets a dark fill with a light edge (or the reverse), or sits in a solid circle, so it stays visible on the brightest and darkest images.
- **Plan for missing data.** Reserve the image's space with a placeholder while it loads or when there is none, so the layout does not collapse. When a value does not exist yet, say what is true ("New") instead of showing "0 reviews" or hiding it.
- **Store assets follow the app.** App Store and Play Store screenshots, app preview videos, custom product pages, in-app event and promotional media, and featuring or award submission art use the same direction, headline style, and imagery mode as onboarding: the mascot when the app has one, otherwise the signature visual. `references/store-assets.md` covers each asset.

**Drawing a mascot** (when the product has one):
- **A silhouette that reads at 32 px.** Test it as a solid shape at widget and notification sizes: if the shape alone is not recognisable, simplify it. One or two distinctive features (an ear, a tuft, a shape of eye) carry more than detail.
- **Built from the palette.** Body in the accent or a neutral from the tokens, with at most one extra colour. Outlines, if any, in ink. It should look like it belongs on the app's canvas in both modes.
- **Dark mode**: check the character on the dark canvas. A dark body needs a light rim or a lighter fill step to keep its silhouette, the same way raised surfaces get lighter in dark mode (`rules/color.md`).
- **A pose sheet**: every pose from the product's expression map, drawn at one size, facing the same way unless the pose needs otherwise, in one stroke weight. Keep it in the design file and as source for the animation.
- **Expression lives in a few parts**: eyes, brows, mouth, and the angle of the body. Keep proportions fixed between poses so it is always the same character.
- **Sized by role**: about a third of the screen on welcome and paywall heroes, smaller on empty states and verdicts, a small corner presence or none on daily screens.
- **Exported for every use**: the animation file for the app, vector or 3× PNG for static poses, and large renders for store and press art, all from the same source.

**Building a signature visual** (when it does not):
- **Find the one view that is the product's idea**: the path of a score over a week, the stack of cards about to expire, the map of places visited, the plan laid out as a timeline.
- **Draw it as a component, not an illustration**, so the hero on onboarding, the empty state, the widget, and the screenshots all render the same code with different data.
- **Give it a showcase state**: larger, with plausible sample data, annotated by hand on onboarding, and a quiet daily state on home.
- **Make it move once**: building itself on first appearance (a line drawing, items dropping into place), with the end frame shown under Reduce Motion.
- **Dress it for events**: the same visual in the event's colours or subject, so event media is recognisably this app.

### When Auditing

- Generic stock photos or unrelated 3D blobs as hero images
- Several imagery styles mixed (flat illustration on one screen, 3D on the next)
- A mascot with one pose reused for every state
- Empty states with an icon and a sentence but no hint of the filled screen
- Placeholder text or zero values in showcase screenshots
- Icons over photos that disappear on light or dark images
- Cards that collapse or shift when an image is missing or still loading
- Zero ratings or counts shown for items that are simply new
- Store screenshots, previews, event media, or submission art that look like a different product from the app, such as a mascot in one and not the other

### Incorrect

```tsx
<EmptyState
  image={require("./assets/stock-team-laptop.png")}
  title="Nothing here yet"
/>
```

### Correct

```tsx
<EmptyState
  image={<FadedPreview items={sampleItems} />}
  title="Your first recipe shows up here"
  action={<Button>Add a recipe</Button>}
/>
```

### Why This Matters

Imagery is what people remember and what makes a product recognisable in a store listing. When it shows the product itself, every image explains what the app does. Generic imagery explains nothing and could belong to any app.

### Alternatives

Editorial and lifestyle products may lead with photography when the photographs are the content (food, travel, fashion). Restrained products can skip imagery entirely and let the data be the visual.
