---
title: Typography
impact: HIGH
tags: type-scale, fonts, display, tabular-numbers, leading, casing
---

**Rule**: Use one type scale and only its steps. Give the display role a distinct weight or face, set body text for reading, and give numbers that line up or change tabular figures.

**Evidence**: Bringhurst, *The Elements of Typographic Style*, sets the measure (line length) and leading conventions. On screen, most studies report faster reading with longer lines, up to about 100 characters, while readers prefer moderate lengths (Dyson 2004), so the 45–75 range is for comfort rather than speed. Apple's HIG and Material 3 both ship a fixed type scale tied to text scaling.

### When Building

- **Choose the face for the tone first.** A face's design sets the product's voice more than any other type choice, so settle it before weight or size. A plain sans reads neutral and serious, a rounded sans friendly, a serif editorial, and a mono technical. Pick from the product's subject and who uses it: a rounded face suits consumer, habit, wellbeing and family products whether or not they have a mascot, and a plain sans suits finance, security, health records and work tools, where trust matters more than warmth. Apply the face to every text role, not only headlines, so the voice stays the same from title to caption. `references/` lists each platform's faces and when to use them.
- **A scale, not ad-hoc sizes.** Use the platform's scale (Apple text styles, Material type roles) or a modular scale on the web. Every text element uses one of its steps.
- **Weight and colour before another size.** Try the base size first and separate levels with weight and a muted tone. Add a size step only when those are not enough.
- **Two or three type roles at most**: display (headlines, hero numbers), text (body, labels), and numeric or mono if the product shows timecodes, codes, or prices. A second font is optional.
- **The system font is a valid display face.** A heavier weight (Heavy or Black) or a different width (Expanded, Condensed) gives it character without shipping a font. Add a custom display face only when the direction calls for it (Editorial serif, a brand face).
- **Display sizes get tight leading** (about 1.0–1.15) and slightly tighter tracking where the font does not do this itself. Body text gets about 1.4–1.6 and a line length of 45–75 characters. Leave tracking alone on Apple text styles, which adjust it per size.
- **Tabular figures** for anything in a column or changing over time: prices, balances, countdowns, timecodes, frame numbers. Proportional digits make values jitter and columns misalign. Right-align numeric columns so digits line up by place value.
- **Sentence case** for headlines and buttons. All caps sparingly, with added tracking: a deliberate expanded-display style or a label that needs to stand apart. A tracked all-caps label above every heading reads as a template.
- **Set a headline word apart only when it carries the point**, such as a number or the product's name. A single italic or accent-coloured word is one of the commonest template signs. Never colour the whole line.
- **Keep text scalable.** Use the platform's scaling text styles or relative units so Dynamic Type and browser zoom still work.

### When Auditing

- More than six distinct font sizes, or sizes off any scale (13, 15, 17, 19, 21 mixed)
- Three or more font families
- A face whose tone fights the product, such as a corporate sans on a playful habit app or a rounded face on a banking app
- A rounded or serif face on headlines only, with the rest of the UI in the plain sans
- Changing numbers in proportional figures (visible jitter, misaligned columns)
- Display text at body line height, or body text at display line height
- Fixed point sizes that ignore text scaling
- Headlines in Title Case Everywhere, or whole sentences in all caps
- An all-caps label above every heading, or one headline word set apart for no reason
- A label-sized style (for example Apple's `.headline` at 17pt) used as a screen title

### Incorrect

```swift
Text("Today").font(.system(size: 22, weight: .semibold))
Text(balance).font(.system(size: 40))
```

### Correct

```swift
Text("Today").font(.largeTitle.bold())
Text(balance).font(.system(.largeTitle, weight: .heavy)).monospacedDigit()
```

### Why This Matters

Type is most of what is on a screen. A consistent scale makes the hierarchy clear without extra colour or boxes. Tabular numbers and tight display leading separate a polished product from a template.

### Alternatives

Editorial and brand-led products may use a custom display face and a separate text face. That is the second font this rule allows. Data-dense tools can use a smaller scale with more steps at the small end. Platform conventions win where they conflict: keep the platform's tracking and scaling.
