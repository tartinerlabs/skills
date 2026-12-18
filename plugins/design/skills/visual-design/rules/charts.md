---
title: Charts
impact: MEDIUM
tags: charts, data-visualisation, rings, sparklines, gridlines, chart-colour, calendars
---

**Rule**: Draw charts with the product's own tokens. The data gets the strongest ink, everything else (grid, axes, labels, the "usual" band) stays quiet, and one thing is highlighted: the current period, the selection, or the goal. Use colour to mean something, never to decorate a series.

**Evidence**: Tufte (*The Visual Display of Quantitative Information*, 1983) argues for spending most of a chart's ink on the data and removing what does not inform: heavy gridlines, borders, shading, 3D. Cleveland & McGill (1984) and Heer & Bostock (2010) found people read position and length far more accurately than colour or area, so colour is best kept for picking out one thing. WCAG 2.2 1.4.11 (Non-text Contrast) asks for 3:1 against adjacent colours for the parts of a chart people need to tell apart.

### When Building

**Chart tokens.** Add a small set to the theme next to the colour roles (`rules/color.md`), with a light and a dark value for each:

| Token | Use | Typical value |
|---|---|---|
| `chart.mark` | The data: bars, the line, ring fills | Ink, or the accent when the chart is the screen's hero |
| `chart.markMuted` | Past periods, unselected marks, "so far" | A lighter step of `chart.mark` that still reaches 3:1 against the canvas (a mid grey on light, about 45–60% ink); quieter than the highlight through hue and weight, never by fading below 3:1 |
| `chart.highlight` | The current period, the selection, a personal best | The accent |
| `chart.band` | The "your usual" or reference range | Ink or accent at about 8–14% |
| `chart.goal` | The goal line | Ink secondary, dashed |
| `chart.grid` | Gridlines and the baseline | Ink at about 6–10%, hairline |
| `chart.label` | Axis labels and annotations | Ink secondary |
| `chart.track` | The empty part of a ring or progress bar | Ink or the ring's own colour at about 12–18% |
| State colours | Verdict zones and status | The verdict tokens, each with a light and dark value |

- **Highlight one thing.** Today's bar in the accent and the rest in muted ink reads in a second; seven bars in seven colours read as decoration.
- **Category colours only when categories are the point**: up to five or six, the same category in the same colour everywhere in the product, and labelled directly (`rules/color.md`, category colours).
- **Colour follows meaning.** Status zones (low, normal, high) use the verdict colours; a series that is just "this week" uses ink. Never use red and green for anything but bad and good, and never only red and green.

**Marks sized for a phone.**
- **Bars**: wider than the gap between them on a week view; corner radius up to half the bar width, on the top only or on both ends for floating bars. A zero value shows a small stub or a dot in `chart.markMuted` (it is data, so it needs 3:1 like any mark), and a missing value shows nothing, so the two read differently.
- **Lines**: 2–3 pt, round caps and joins. A smooth curve only when the data is continuous, and then a monotone one that never overshoots the data (a curve that dips below zero between two positive values is lying). Show points only on sparse data and on the selection.
- **Areas**: a single fill under one line, fading from about 20% to transparent, is fine. Several filled series overlapping are not; use lines.
- **Bands**: a soft fill with no outline, behind the data, labelled at its edge.
- **Rings**: stroke about 10–14% of the diameter, round caps, the track visible, and the number centred in the display weight with its unit underneath. Concentric rings get a gap of about one third of the stroke.
- **Calendar and streak cells**: circles or rounded squares on a strict grid, filled, partly filled (a filled wedge or a lighter fill), or empty in `chart.track`; today with a ring in ink.
- **Sparklines**: 20–32 pt tall, no axes, the line in ink secondary with the last point as a dot in `chart.mark`.

**Quiet structure.**
- Two to four horizontal hairlines, no vertical gridlines, no chart border, no background panel unless the chart sits on a card.
- Axis labels in the caption size, `chart.label`, tabular figures, the fewest that place the data. Value labels on the trailing edge on phones, so the most recent data is next to them.
- Directly label lines and bars instead of a legend; when a legend is unavoidable, put it above the chart in the order of the data.

**The selected state.** A vertical rule in `chart.label` at the selection, the selected mark at full strength, everything else at `chart.markMuted`, and the value in the chart header in the display weight. Keep the header's height fixed so the chart does not jump.

**Type.** The header number in the display role with tabular figures, or in the mono face (`rules/typography.md`); units in the secondary size next to it.

**Dark mode.** Do not just invert. Muted marks need their own dark value that still reaches 3:1 against the dark canvas; the accent may need its lighter step; gridlines that vanish need a touch more ink. Check each chart token against its canvas in both modes.

**Motion.** Draw a chart in once when it first appears (about 300–500 ms, ease-out); morph between periods rather than redrawing from zero; show the final frame when the system asks for reduced motion. The timing belongs to an animation skill, when installed.

**Size.** On a phone, the main chart about 180–240 pt tall with room for its labels inside the safe area; charts in a list or on a home card about 100–140 pt; nothing that needs pinching to read.

**Avoid**: 3D, drop shadows on marks, gradients that vary by value with no meaning, glossy rings, animated backgrounds behind a chart, and the chart library's default colour cycle.

### When Auditing

- The chart library's default palette or colour cycle, unrelated to the product's tokens
- Every bar or series a different colour with nothing highlighted
- Heavy gridlines, chart borders, or a background panel competing with the data
- Lines thinner than about 1.5 pt or thicker than about 4 pt on a phone; curves that overshoot the data
- Rings with no visible track, or a number that is not centred and labelled
- Zero and missing values drawn the same way
- Chart colours that vanish or glare in dark mode; marks under 3:1 against the canvas where they must be told apart
- 3D, shadows, or gloss on marks
- A legend where direct labels would fit

### Incorrect

```tsx
<BarChart
  data={week}
  colors={["#6366F1", "#22C55E", "#F59E0B", "#EF4444", "#06B6D4", "#A855F7", "#EC4899"]}
  gridLines={{ horizontal: 8, vertical: 7, color: "#D4D4D8" }}
  showLegend
/>
```

### Correct

```tsx
<BarChart
  data={week}
  barColor={(day) => (day.isToday ? theme.chart.highlight : theme.chart.markMuted)}
  partial={(day) => day.isToday}
  band={{ from: usual.low, to: usual.high, color: theme.chart.band, label: "Your usual" }}
  gridLines={{ horizontal: 3, color: theme.chart.grid }}
  labelColor={theme.chart.label}
/>
```

### Why This Matters

Charts are often the most distinctive thing in a product that tracks anything: the signature visual on its onboarding, widgets, and store screenshots. A chart in the library's default colours makes the whole product look like a template, and a chart where everything is loud makes the one thing that matters hard to find. Quiet structure with one highlight is what makes a chart readable in a glance and recognisably part of the product.

### Alternatives

Analytical tools for experts (finance terminals, scientific and monitoring software) can carry more gridlines, full axes, legends, and many series, because their users read charts closely and compare precisely. Editorial and data-journalism pieces can use more expressive styling and annotations. A brand with an established data palette keeps it, applying the same one-highlight discipline within it. Charts that depict a physical quantity with a conventional colour (temperature, a map's elevation) keep the convention.
