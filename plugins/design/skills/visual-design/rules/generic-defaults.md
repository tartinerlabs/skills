---
title: Generic Defaults
impact: MEDIUM
tags: template-look, defaults, ai-slop, first-impression
---

**Rule**: Find and replace the defaults nobody chose. A UI looks generic when its look comes from the framework, the component library, or the first suggestion, not from the product.

**Evidence**: First impressions of visual appeal form within about 50 milliseconds and persist (Lindgaard et al. 2006). Users who see the same defaults across many products read them as "template", and transfer that judgement to the product's quality (aesthetic-usability effect, Kurosu and Kashimura 1995). Generated interfaces now repeat a small set of looks whatever the subject, so those looks read as "made by AI" in the same way.

### When Building

Before calling a screen done, check for these defaults and replace each one with a choice:
- **Untinted greys** (`gray-100`, `#F5F5F5`, `#E5E5E5`) and pure white and black. Tint them (`rules/color.md`).
- **A purple-to-blue or rainbow gradient hero.** Replace it with the product's signature visual.
- **The same radius and shadow on every block.** Use a scale and cards by role (`rules/surfaces.md`).
- **Everything centred**: headings, paragraphs, and buttons stacked down the middle. Left-align the content.
- **The library's default primary colour** (Tailwind blue, Material purple, the system blue in a non-native-styled app).
- **Emoji or generic icons in place of the product's content.** Use real data or the signature visual.
- **Three equal feature cards with icons**, which is the default marketing layout. Show the product instead.
- **Default font at default weights only.** Even a heavier display weight is a choice.
- **Glass, glow, and gradient borders added for "modern".** Use them only when the direction calls for them.

Generated UI has its own defaults. Each is legitimate when the brief asks for it, and a tell when it appears because nothing else was chosen:
- **Warm cream background, display serif, and a terracotta or clay accent.**
- **Near-black background with one acid-green or vermilion accent.**
- **Broadsheet styling**: hairline rules, no radius, and dense newspaper columns on content that is not editorial.
- **Identical rounded cards** with one soft grey shadow under each, and gradient washes as decoration.
- **Template chrome on every section**: a tracked all-caps label above each heading, details joined with middle dots (`A · B · C`), an arrow added to every link and button, monospace for small labels, and numbered markers (`01`, `02`, `03`) on content that is not a sequence.
- **One word in the headline set apart** in italic, bold, or the accent colour.

### When Auditing

- Count how many of the defaults above, generated ones included, appear on the first screen. Three or more reads as a template.
- Check that each structural device (label, number, divider, outline) says something about the content. One that only decorates is a default.
- Ask whether a screenshot could belong to any other app in the category. If yes, the product's own content is missing.
- Check that the component library's theme has been set, not left at its defaults.

### Incorrect

```tsx
<section className="text-center bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl shadow-lg p-8">
  <h1 className="text-4xl font-bold">Supercharge your workflow</h1>
  <button className="bg-blue-500 rounded-lg">Get started</button>
</section>
```

### Correct

```tsx
<section className="bg-surface px-6 py-16">
  <h1 className="font-display text-5xl text-ink">A week of dinners,<br />planned in minutes.</h1>
  <ProductPreview className="mt-10 -rotate-2" />
  <button className="mt-8 rounded-full bg-ink text-surface">Plan this week</button>
</section>
```

### Why This Matters

Defaults are why products made with the same stack look alike. Replacing a handful of them with deliberate choices does more for how polished a product looks than any amount of extra decoration.

### Alternatives

When the brief names one of these looks, follow it: the brief's own words win. Internal tools, admin panels, and prototypes can keep library defaults. Consistency matters more there than character. A product that deliberately follows the platform's native look (system colours, system font, standard components) has made a choice, not accepted a default.
