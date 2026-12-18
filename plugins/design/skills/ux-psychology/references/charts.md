# Charts, Stats, and History Screens

How the rules apply to any screen that shows numbers over time or across categories: a Stats or Trends tab, a history calendar, a detail screen behind a score, a ring of daily goals, a chart on a dashboard, a sparkline in a widget. It covers phones first, since that is where most of these screens live, and notes where the web differs. Load it alongside the platform guide. For the signed-in home of a SaaS product, also load `references/dashboards.md`; for a screen that leads with a score, `rules/verdicts.md` decides what sits above the chart.

## Start From the Question

Cleveland & McGill (1984, *Journal of the American Statistical Association*) ranked how accurately people read quantities: position along a common scale first, then length, with angle, area, and colour intensity last. Heer & Bostock (2010, CHI) replicated the ranking with crowdsourced readers. So a chart is chosen by the question the person brings, and drawn with position and length wherever it can be.

| The person asks | Show | Avoid |
|---|---|---|
| How am I doing today? | The verdict and the number (`rules/verdicts.md`); a ring or bar only when there is a goal | A chart before the number |
| Is it going up or down? | A line over a stated period, or a sparkline beside the number | A trend arrow from two points |
| How does this compare to my usual? | Bars or a line with a shaded "your usual" band behind it | A second axis, or a comparison the person has to compute |
| Which day or category was highest? | Bars, labelled directly, sorted when order in time does not matter | A pie with more than three slices |
| Did I do it every day? | A calendar or grid of days, filled, partly filled, or empty | A line that implies values between days |
| What share is each part? | One stacked bar, or a donut with two or three parts | A pie of many thin slices, 3D anything |
| How close am I to the goal? | A progress ring or bar with the goal marked and the remainder in words ("2,140 steps to go") | A gauge without a target |
| When during the day? | Hourly bars or a timeline strip | A 24-slice radial chart |

- **One chart per question.** A screen that answers three questions shows three small charts in order of importance, not one chart with three series.
- **The number comes before the chart.** Most visits end at the summary number and its comparison ("6 h 52 m · 25 min more than your usual"); the chart is there for the person who wants to see why (`rules/cognitive-load.md`, `rules/progressive-disclosure.md`).

## The Stats Screen

A Stats, Trends, or History tab on a phone works best in a fixed order, so the person learns where to look:

1. **Period switcher** at the top: a segmented control with Day, Week, Month, Year (or the subset that makes sense), and the period's dates under it with arrows or a swipe to step back
2. **The summary for the period**: the main number in the display size, its unit, and a comparison with the previous period of the same length ("Average 7 h 4 m · up 18 min on last week"). Add a verdict word when the metric has one
3. **The main chart**, about a third of the screen height
4. **One insight sentence** the chart proves: "You slept longest on Saturdays." Written by the app, plain, specific to this person's data (`rules/microcopy.md`)
5. **Breakdown rows**: the supporting metrics, each with its value, a status word, and a sparkline (`rules/verdicts.md`)
6. **History**: the calendar or list of individual days or entries, each opening its own detail

- **Tapping a chart opens its detail**, a full screen with a larger chart, the period switcher, and the list of values behind it. The summary chart on a home screen stays small and static.
- **Keep the axes still when the period changes**, or animate between them; a chart that jumps to a new scale looks like a new chart, and people lose the comparison they were making.
- **Switch the metric, keep the chart.** When several metrics share one time axis (load, duration, distance), a row of chips under the period switcher picks which one the chart shows, instead of stacking four charts. One chip is selected at a time, filled in ink or the accent with a second cue (the `visual-design` skill's actions rule); the summary number, unit, and axis change with it, and the chips scroll sideways when they outgrow the width. Summary tiles under a chart can do the same job: tapping a tile selects it and swaps the chart above. Either way, the chart animates between metrics rather than redrawing, and the selected metric is remembered for the next visit.
- **Personal records** ("Longest run: 14.2 km, 3 March") belong on this screen as a short list, not as confetti on every chart.

## The Person's Own Baseline

A value means little until it is placed against something. The person's own history is the comparison people trust most, because it is about them (`rules/verdicts.md`).

- **Shade a "your usual" band** behind the line or bars: a soft fill between, for example, the 25th and 75th percentile of the last 30 or 60 days. Label it once at its edge ("Your usual"), not in a legend.
- **Say how the baseline is made** in the explanation sheet: which days it uses and how it moves. A band that changes without explanation loses trust.
- **Before there is enough history**, use a general reference range and say so ("Typical for adults: 7–9 h"), then switch to the personal band and tell the person once that it now reflects them.
- **A goal line differs from a usual band.** The goal is a target the person set: a dashed horizontal rule with its value. The band is what they normally do. Show both only when both matter, and label each.
- **Readings outside the band get the status word**, not a new colour alone ("Above your usual").

## Periods and Aggregation

- **Each period has its own unit of mark**: Day shows hours, Week shows seven daily bars, Month shows daily bars or weekly groups, Year shows twelve monthly bars or averages. Never squeeze 365 bars onto a phone.
- **Say whether a value is a total or an average.** "Total 52 km" and "Daily average 7.4 km" answer different questions; the label goes next to the number.
- **The current period is incomplete.** Draw today's bar or this week's total in the "so far" style (lighter or outlined) and say "so far", so a half-finished day does not read as a bad one.
- **Compare like with like**: "this week so far" against "last week up to the same day", not against last week's full total.
- **Default to the period the person checks most**, usually Week for daily habits and Month for money, and remember the last one they chose.
- **Follow the locale** for the first day of the week, date formats, and number formats.

## Reading Exact Values on Touch

Phones have no hover. The pattern people already know from system health and finance apps:

- **Drag along the chart to scrub.** A vertical line follows the finger, the selected mark goes full strength while the rest dim, and the value and date **replace the summary number at the top** of the chart. A floating label under the finger is hidden by the finger.
- **A light haptic tick** as the selection moves from one mark to the next; release returns the summary.
- **Tap a bar to select it** and keep it selected, so the person can read it without holding on. Tap again or tap outside to clear.
- **Horizontal drags scrub, vertical drags scroll the page.** Start scrubbing only after a short press or a clearly horizontal movement, or the chart traps people trying to scroll past it.
- **Swipe or arrows to change the period.** When the chart itself scrolls through time, snap to whole periods and keep the period switcher in step.
- **On the web**, hover shows the same value, the chart's points are reachable by keyboard, and the chart still reads without either (`references/web.md`).

## Rings, Progress, and Gauges

- **A ring is for a goal the person closes**, daily or weekly. Up to three concentric rings, each a different goal, each labelled with its name and "4,210 / 6,000" next to or inside the ring.
- **Show going past the goal**: the ring continues into a second lap or the bar extends beyond the mark, and the words say "120% of goal". Stopping at full hides the effort.
- **No ring for a number without a goal.** A ring that fills to an arbitrary maximum implies a target that does not exist; use the number and a bar with the range shaded instead.
- **A gauge needs zones and words**: the coloured ranges labelled ("Low", "Normal", "High") and the needle's value in text. Otherwise a bar with the same zones is easier to read and takes less space.

## History: Calendars and Streak Grids

- **One cell per day**, in a month grid that matches the system calendar's week start. Filled for done, partly filled for partly done, empty for not done, and no mark for days before the person started or in the future.
- **Today has its own marker**, a ring or outline, so the person finds it in one look.
- **Tapping a day opens that day**, with the entries behind it and the way to edit or add one.
- **Count streaks kindly.** Say how rest days, skipped days, and illness affect the streak before the person loses one, and offer a way to keep it fair (a planned rest day, a freeze). A streak that resets without warning punishes the people most engaged (`rules/emotional-design.md`, `rules/goal-gradient.md`).
- **A year view** is a grid of small squares by week: the pattern matters there, not the individual day.

**A timeline grouped by day** suits apps that log several kinds of entry (a workout, a night's sleep, a vitals check):

- **A date heading per day**, relative for recent days ("Today", "Yesterday", "Tuesday") and absolute after a week, sticky while its entries scroll past.
- **A thin vertical rail beside each day**, coloured by that day's overall verdict, so a scroll down the list reads as a run of good and bad days before any row is read. The colour follows the day's verdict word, which the heading or first row states (`rules/verdicts.md`).
- **Compact entries under it**: a pill or short row per entry with an icon, the number-first title ("0.8 km Outdoor Walk", "Fair sleep"), and at most one small visual (a dot strip, a sparkline). Each opens its own detail.
- **Days with nothing logged** collapse into one line ("3 days with no entries") rather than three empty headings (Little, Missing, or No Data, below).

## Periodic Recaps

A weekly, monthly, or yearly recap turns the history into a story the person wants to see, and a reason to come back that is about them, not the app.

- **A fixed rhythm**: the weekly recap on the same morning each week, the monthly on the first, the yearly in the last week of the year or on the anniversary of their first entry. Announce a new one once, as a dismissible card at the top of the feed or one notification ("Your November recap is here. You showed up 29 times."), and keep past recaps in a list on the stats or history screen, newest first, the unread one marked New.
- **Lead with the person's best numbers, then the honest rest.** Totals, records, the best day, a comparison with the previous period, and one insight sentence; a recap of a hard month is still kind ("A quieter month. Your longest walk was still 6 km."). Never shame a low period (`rules/emotional-design.md`).
- **A story-style sequence suits a recap**: one figure per full-screen card, tap or swipe to advance, a progress bar per card at the top, and a final shareable card. Each card holds still until tapped, with a pause on press, and Reduce Motion shows them without the transitions; never auto-advance faster than the text can be read (the `accessibility` skill's motion and timing rule).
- **Sharing**: the share image is designed for it, with the app's name and the period, and never includes data the person has not chosen to show (exact weight, location).
- **Too little data for a recap** says so and shows what would make one ("Log 3 more days this week for a recap"), rather than a recap built on two entries.
- **A mascot fits recaps** when the app has one (`rules/mascots.md`); without one, the signature chart or visual does the celebrating.

When past recaps are a premium feature, show them locked rather than hidden (`references/paywalls.md`, locked content).

## Little, Missing, or No Data

- **No data yet**: an empty state with a sample chart, clearly marked as an example, the sentence "Your sleep will appear here after your first night", and the one action that fills it (`rules/microcopy.md`).
- **One or two values**: show them as points with their values, not as a line or a trend. Tell the person what more data unlocks ("Log 3 more days to see your trend") and show the progress (`rules/goal-gradient.md`).
- **Missing days are gaps**, not zeros. Break the line across them and leave the bar empty with a faint placeholder; zero is a value the person recorded, missing is not.
- **Data still syncing or estimated** is marked as such ("Syncing from Watch", a dotted segment), so a late sync does not look like a bad day (`rules/system-status.md`).
- **Outliers stay visible**: a scale that adapts to one spike flattens everything else. Cap the axis with the spike marked as going off the top, or let the person switch scale.

## Annotations

- **Label events on the chart where they happened**: a goal reached, a personal best, a change the person logged (new medication, a move, a new plan). A small marker and a short label beat a legend.
- **Directly label lines and bars** where there is room, at the end of a line or above a bar, instead of a colour legend people must match.
- **One insight, not a list.** If the app finds three things worth saying, show the most useful and let the person open the rest.

## Numbers and Axes

- **Bars start at zero.** A bar's length is its value; a cut axis exaggerates differences. Lines may zoom in on their range, with the axis labelled so the zoom is visible.
- **Few axis labels**: two to four values on the value axis, and enough time labels to place the data (every day for a week, a few dates for a month). Units once, on the axis or in the header.
- **No second value axis.** Two series in different units go in two charts stacked with the same time axis.
- **Round for reading**: "6 h 10 m", "$1.2k", "41 days". The exact value appears on selection.
- **Tabular figures** everywhere numbers sit in a column or update (the `visual-design` skill's typography rule).

## Charts Outside the App

The same data appears in places with no room for a chart and no way to interact:

- **Widgets**: the number, its verdict word, and at most a sparkline or a ring. A full chart at widget size is unreadable.
- **Notifications and Live Activities**: words and one number ("You're 20 min ahead of your usual bedtime"). No charts.
- **Watch faces and complications**: the ring or the number alone.
- **Share images**: the chart redrawn for the share size, with the period and the app's name, and no private data the person did not choose to share.
- **Store screenshots and onboarding**: the chart is often the signature visual, drawn with plausible sample data (the `visual-design` skill's store assets guide).

## Accessibility

- **Every chart has a text summary** read as its label: what it shows, the period, and the takeaway ("Sleep, last 7 days. Average 7 hours 4 minutes, longest on Saturday").
- **The values are reachable**: as a list or table on the detail screen, as an audio graph on Apple platforms, or as adjustable focus that steps through the points.
- **Colour never carries the state alone**: the status word, a pattern, or a direct label does too.
- Defer to the `accessibility` skill's text-alternatives and contrast rules, when installed.

## Building It

The behaviour above, per stack. Check the installed version before relying on an API.

- **SwiftUI (Swift Charts)**: `Chart` with `LineMark`, `BarMark`, and `AreaMark(x:yStart:yEnd:)` for a band that follows the data; `RectangleMark(yStart:yEnd:)` for a fixed "your usual" band across the plot; `RuleMark(y:)` for a goal; `SectorMark(angle:innerRadius:)` for a donut. `.chartXSelection(value:)` binds the scrubbed value to state that drives the header; `.chartScrollableAxes(.horizontal)` with `.chartXVisibleDomain(length:)` scrolls through time. `.accessibilityChartDescriptor(_:)` with an `AXChartDescriptorRepresentable` gives VoiceOver users the audio graph. `.sensoryFeedback(.selection, trigger:)` on the selected value for the haptic tick.
- **Jetpack Compose (Vico)**: `CartesianChartHost` with `rememberCartesianChart(rememberLineCartesianLayer(), rememberColumnCartesianLayer(), …)`, data fed through a `CartesianChartModelProducer`, a marker from `rememberDefaultCartesianMarker` for touch selection, and `rememberVicoScrollState()` for scrolling. Rings and calendar grids are simpler drawn with `Canvas`. Add a `contentDescription` summary through `Modifier.semantics` on the chart.
- **React Native and Expo (Victory Native XL, `victory-native`)**: `CartesianChart` with `Line`, `Bar`, and `Area` in its render function; `useChartPressState` passed to `chartPressState` tracks the finger, and its shared values drive the header through Reanimated. Axis labels need a Skia font from `useFont`. Rings and calendar grids are simpler drawn directly with `@shopify/react-native-skia` or `react-native-svg`. Add `expo-haptics` `selectionAsync()` when the selected index changes, and an `accessibilityLabel` with the summary on the chart's container.
- **Web**: the project's chart library or hand-written SVG. Points or bars focusable with a visible focus ring, an `aria-label` summary on the chart, and the data table one click away.

## When Auditing

- A chart with no number above it, or a number with no comparison
- A chart type that does not fit the question (a pie of many slices, a ring with no goal, a line across days with no data)
- Bars with a cut axis; a second value axis
- No period shown, or charts side by side with different periods
- A half-finished day or week drawn as if complete
- Missing data drawn as zero, or one data point drawn as a trend
- Scrubbing that hides the value under the finger, or traps vertical scrolling
- A legend where direct labels would fit; state carried by colour alone
- A chart with no text summary or no way to reach its values
- A widget or notification trying to show a full chart
- Four stacked charts of the same period where one chart with a metric switcher would do
- Recaps that shame a low period, auto-advance faster than people can read, or share data the person did not choose to show

## Neighbouring Skills

This guide decides which chart, what goes around it, and how it responds. When installed, defer to:

- the **visual-design** skill's chart rule for chart colours, mark styling, gridlines, and how charts look in light and dark mode
- the **accessibility** skill for chart text alternatives and contrast
- an **animation** skill for the timing of chart transitions
