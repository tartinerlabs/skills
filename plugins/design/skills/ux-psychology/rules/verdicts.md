---
title: Verdicts
impact: HIGH
tags: score, status-word, daily-summary, metrics, readiness, health, interpretation, dashboard
---

**Rule**: When a screen reports numbers the person checks often (a score, a balance, a streak, a countdown), lead with what they mean. Give a one- or two-word verdict, then one line of advice, then the numbers. Pair every metric with a status word, so nobody has to know the healthy range to read the screen.

**Evidence**: Hibbard & Peters 2003, "Supporting informed consumer health care decisions: data presentation approaches that facilitate the use of information in choice" (*Annual Review of Public Health*) — people use numbers better when the display says how to read them (good or bad, high or low) instead of leaving the evaluation to them. Peters et al. 2006, "Numeracy and decision making" (*Psychological Science*) — people who are less at home with numbers draw less meaning from raw figures, and a large share of adults fall in that group. Zikmund-Fisher et al. 2010, "A demonstration of 'less can be more' in risk graphics" (*Medical Decision Making*) — adding detail people do not need lowers how well they understand the part that matters.

### When Building

**The order on the screen:**
1. **Greeting**, optional, with the person's name and the date or time of day: "Good morning, Sam"
2. **Verdict**: one or two words in the display size, coloured by state: "Ready", "Take it easy", "On track", "Overdue"
3. **Advice**: one line on what to do about it, in the product's voice: "Your body is primed for a hard effort today."
4. **The score or number**, large, with its unit and its range ("72 of 100", a ring, or a bar with the range shaded)
5. **Supporting metrics**, each as a row or tile: label, value, status word, and a small trend
6. **A way to correct the input**: "Anything to add?" for context the app cannot know (a late night, an illness, a manual entry)

**Choosing the verdict words:**
- **Three to five states, not more.** Name them in everyday words and say what they mean for today: "Rest", "Easy", "Ready", "Push" beat "Low", "Moderate", "High", "Very high".
- **Write the thresholds down** where design and engineering both see them, with the verdict, colour, mascot pose (`rules/mascots.md`), and advice line for each band. One table, used by the screen, the widget, the notification, and the store screenshots.
- **Neutral or kind on bad days.** "Take it easy" instead of "Poor". The bad state still has to read as bad: honest wording, never a cheerful face on it (`rules/emotional-design.md`).
- **Explain the verdict on tap.** One sheet with why: which inputs pulled it up or down, in a sentence each. People trust a verdict they can question (`rules/progressive-disclosure.md`).
- **Say when there is not enough data.** "Not enough data yet: 3 more nights" beats a confident verdict from one night. Show progress toward the first real verdict (`rules/goal-gradient.md`).

**Status words on every metric:**
- Each value gets a word next to it: "Heart rate variability 48 ms · Normal", "Sleep 6 h 10 m · Below your usual".
- **Compare with the person's own baseline** where one exists ("above your usual"), and with a general range only where the person has no history yet. Say which one you used.
- **Colour follows the word, never replaces it.** The word, an arrow, or an icon carries the state for people who cannot see the colour (the `accessibility` skill, when installed).
- **Trends as a small arrow or sparkline**, with the period stated ("7-day"). The chart behind a metric, its period, and its "your usual" band follow `references/charts.md`.

**Numbers that read well:**
- Monospaced or tabular figures so values line up and do not jitter when they update (the `visual-design` skill's typography rule).
- Round to what the person can act on: "6 h 10 m", not "6.1667 h"; "41 days", not "41.3 days".
- Units always, in a lighter weight than the number.

**Where else the verdict goes:**
- **Widgets and complications** show the verdict word and score, not the score alone. A widget is a glance; a number without a word fails it.
- **Notifications** lead with the verdict and the advice ("Ready: a good day for a hard effort"), not "Your score is 82".
- **The top of the screen** may carry the state as a soft background glow behind the score, in the verdict's colour, as long as the word is still there and the text over it keeps its contrast (the `visual-design` skill's colour rule, state-tinted hero areas).
- **Store screenshots** show a verdict screen with plausible data, since it is the product's idea in one frame (the `visual-design` skill's store-assets reference).

**Figures people might act on:** a score derived from health, money, or safety data can lead someone to train through an illness or skip a payment. Say what the figure is and is not, where it is shown:
- **A one-line note under the figure group**, in the secondary colour, the first time and on its detail screen: where the data comes from and that it is a guide, not a diagnosis ("From your watch, not a medical device. Use it as a reference."). Not a modal, not a wall of text, and not repeated on every card.
- **Say why an input is asked for, where it is asked.** A short footnote under personal details (age, weight, income) saying what each one changes in the figures, and where the data is stored ("Used to estimate your calories. Stays on this device.").
- **Point to a person when the figure is alarming.** A verdict at the bad end of a health or money range says who to talk to, plainly, without the mascot (`rules/mascots.md`, `rules/emotional-design.md`).
- **The full statement** lives in the settings footer and the legal pages (`references/settings.md`). Regulated products follow their regulator's wording, which overrides this guidance.

**Without a daily metric:** apps that track deadlines, balances, or progress use the same pattern with a countdown or a status: "On track · 3 renewals this quarter, the next in 41 days."

### When Auditing

- A score, ring, or chart with no words saying whether it is good
- Metrics listed with values only, so the person must know the healthy range
- Colour as the only signal of state
- More than five verdict states, or states named in jargon ("Zone 3", "Moderate-high")
- A confident verdict from too little data, with no "not enough data yet" state
- A verdict with no way to see why or to add missing context
- Widgets or notifications that show the bare number
- Health, money, or safety figures with no note on what they are based on and that they are not advice, or inputs asked for with no reason given
- Different thresholds for the same verdict in the app, the widget, and the notification

### Incorrect

```tsx
<Text style={styles.score}>63</Text>
<Row label="HRV" value="38 ms" />
<Row label="Resting HR" value="61 bpm" />
<Row label="Sleep" value="5.83 h" />
```

### Correct

```tsx
<Text style={styles.greeting}>Good morning, Sam</Text>
<Text style={[styles.verdict, { color: theme.state.easy }]}>Take it easy</Text>
<Text style={styles.advice}>A short walk will help more than a hard run today.</Text>
<ScoreRing value={63} max={100} accessibilityLabel="Readiness 63 of 100, take it easy" />
<MetricRow label="Heart rate variability" value="38 ms" status="Below your usual" trend="down" />
<MetricRow label="Resting heart rate" value="61 bpm" status="Normal" trend="flat" />
<MetricRow label="Sleep" value="5 h 50 m" status="Short" trend="down" />
<Button variant="secondary" onPress={addContext}>Anything to add?</Button>
```

### Why This Matters

A number on its own asks the person to do the interpretation, and most people cannot or will not. A verdict word does that work for them, so the screen is understood in the three seconds a daily check gets. The numbers below it are still there for people who want them, and the explanation sheet keeps the verdict honest.

### Alternatives

Expert tools for people who chose the product for the raw numbers (trading, lab, professional training software) can lead with the figures and keep verdicts as an option. Products with no thresholds to judge against, such as a plain log or a journal, need no verdict.
