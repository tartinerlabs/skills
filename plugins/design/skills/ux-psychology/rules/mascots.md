---
title: Mascots
impact: MEDIUM
tags: mascot, character, onboarding, empty-states, bad-news, tone, brand
---

**Rule**: Decide whether a product gets a mascot from its subject, not from taste. A character earns its place when the subject makes people anxious or guilty, bad news is frequent, and people open the app often. Everywhere else, the product's own content and voice carry the warmth. A mascot never uses guilt or sadness to pull people back.

**Evidence**: Reeves & Nass, *The Media Equation* (1996) — people respond to computers and media socially, as they would to people, even when they know better. Epley, Waytz & Cacioppo 2007, "On seeing human: a three-factor theory of anthropomorphism" (*Psychological Review*) — people readily read minds and feelings into anything with human features, most of all when they want connection. Glocker et al. 2009, "Baby schema in infant faces induces cuteness perception and motivation for caretaking in adults" (*Ethology*) — round faces, large eyes, and big heads (Lorenz's *Kindchenschema*) are rated cuter and draw a caring response. Lester et al. 1997, "The persona effect: affective impact of animated pedagogical agents" (CHI) — a lifelike on-screen character made learners rate the experience more positively.

### When Building

Decide before the visual direction is set: the answer chooses between a character-led look and one where the product's content is the hero (the `visual-design` skill, when installed).

**Use a mascot when most of these hold:**
- The subject carries anxiety or guilt: exercise, habits, chores, deadlines, learning, saving
- The product delivers bad news often: missed, behind, overdue, expired, a poor score
- People open it often enough to get to know a character (daily or weekly)
- The audience is broad, not specialists who chose the tool for precision

**Skip it when any of these hold:**
- Trust or precision is the product: money, finance tools, medical, legal, security
- The product records the person: location, journals, health records. A face in an app that watches you can feel like being watched
- It is a quick utility people open, use, and close
- The subject is grief, safety, or crisis, where cuteness reads as flippant
- It is an expert or internal tool

**Without a mascot**, put the warmth elsewhere: the product's own content as the hero image, a voice that speaks to the person by name, a verdict in plain words before the numbers, and celebrations of what the person achieved (`rules/emotional-design.md`, `rules/microcopy.md`). Store media leads with that content too.

**The decision covers the product's whole public face, not only the app.** Store screenshots, app preview videos, custom product pages, in-app event and promotional media, featuring nominations and award submissions, and press or social art all follow the same answer. A mascot that lives in the app but is missing from the store listing, or a store listing built around a character the app never shows, makes the two look like different products.

**With a mascot:**
- **Introduce it once.** It greets the person by name during onboarding and can ask for theirs in return. After that it appears; it does not re-introduce itself.
- **Its expression follows the person's state**: sympathetic on bad news, pleased on success, calm while waiting. Never more upbeat than the news, and never sadder than it.
- **It softens the news; the interface keeps the facts.** The status word and number stay in text next to it, so the expression is never the only signal.
- **It frames moments and never blocks a task.** Use it on onboarding, empty states, results, errors, and the paywall. Never put it between the person and a routine action, and never make them tap through its dialogue.
- **It talks rarely.** Mostly an expression, an occasional line, and lines that vary, so it does not say the same thing every day.
- **No guilt.** A crying, begging, or disappointed mascot in screens or notifications ("Don't leave me!", "You let me down") is confirmshaming and nagging. Report it as CRITICAL under `rules/deceptive-patterns.md`.
- **It anchors the showcase media.** Pose it on the first screenshot, at the hook of the preview video, and on event and nomination art, in the same poses and drawn by the same hand as in the app. Store media is where the character is first met, so it introduces the app's idea, not just a cute face.
- **Accessible as drawn.** Hide a decorative mascot from screen readers when the text beside it says the same thing; give one that carries meaning a text equivalent; respect Reduce Motion for its animations.

**Write a character brief before drawing it.** One page, shared by design, copy, and engineering:

| Field | What to decide | Example |
|---|---|---|
| Name | Short, easy to say, not a pun on the product name | "Tick" |
| Role | What it is to the person: a coach, a companion, a guide, a sidekick | A calm companion who keeps watch over deadlines |
| Temperament | Two or three traits, and the one it never shows | Calm, dry, kind; never panicked |
| What it knows | Only what the app knows. It never claims feelings about the person's data it cannot have | Knows the dates; does not "miss" the person |
| Voice | Sentence length, person, contractions, emoji or none | Short, first person, contractions, no emoji |
| Never | The lines it will not cross | Guilt, nagging, jokes about money or health, talking during a task |

**Map every expression to a state, once.** Make one table and use it everywhere the mascot appears, in the app and in store media:

| App state | Pose | Typical placement |
|---|---|---|
| First meeting | Waving, facing the person | Welcome, introduction |
| Listening | Head tilted, attentive | Name and personalisation screens |
| Working | Busy, focused, small motion | Setup, sync, long loads |
| Good news | Pleased, upright | Verdict "on track", goal met, renewal done |
| Neutral | Resting, relaxed | Home on an ordinary day |
| Needs attention | Concerned, leaning in, never crying | Due soon, below target |
| Bad news | Sympathetic, steady | Overdue, missed, poor score |
| Empty | Curious, looking at the empty space | Empty lists, first day with no data |
| Error | Puzzled, not hurt | Failed sync, no connection |
| Celebration | One bigger animation, used rarely | Milestones, first week, annual summary |
| Paywall | Presenting what the plan adds | Paywall hero |
| Asleep | Eyes closed | Quiet hours, night mode, paused tracking |

Eight to twelve poses cover most products. A pose not in the table does not ship.

**Write its lines to rules:**
- **One line, under about 12 words**, then the interface takes over. The facts go in the normal text, not in the mascot's speech.
- **A pool, not a script.** Write three to five variants for each repeated moment and rotate them so the same line does not appear twice in a row; keep milestones and errors fixed so they stay clear.
- **Speak about the situation, not the person's character.** "That one slipped past. Let's sort it." works; "You forgot again" does not.
- **No line in notifications that would read as guilt** out of context. Notifications use the product's voice and the verdict (`rules/verdicts.md`).
- **Localise the lines** as copy, with context notes for translators about the character's temperament.

**Place it deliberately.** Checklist for a product with a mascot:
- In the app: welcome, introduction, setup, paywall hero, empty states, the daily verdict, errors, milestones, the annual or monthly summary
- Outside the app: the app icon only if the character is the brand (otherwise the icon stays the product mark), widgets on their larger sizes, notification rich media where the platform allows it, the first store screenshot, the preview video's opening, in-app event cards, featuring and award art, social and press kits
- Never: settings, forms, payment details, destructive confirmations, and system dialogs

**Build it so the poses stay consistent:**
- **One source file for all poses**, animated by state rather than by separate clips, so transitions between poses look like one character. A state-machine animation runtime does this on every platform: a file whose inputs set the pose (in React Native and Expo, `rive-react-native`'s `<Rive>` with `setInputState`; on Apple platforms and Android, the same runtime's native packages). Check the installed versions before relying on an API.
- **Short one-shot celebrations** can be Lottie (`lottie-react-native`, `lottie-ios`, `lottie-compose`), exported from the same drawings.
- **Static poses as vector or high-resolution images** for store media, widgets, and notifications, rendered from the same source so the drawing matches.
- **Reduce Motion**: show the end pose without the animation (`useReducedMotion()` in Reanimated, `accessibilityReduceMotion` in SwiftUI, the system animator scale on Android).
- **Map the app's state to the pose in one place in code** (a `poseFor(state)` function next to the verdict thresholds), so the screen, widget, and notification can never disagree.

### When Auditing

- A mascot in a product where trust, precision, or privacy comes first, undercutting it
- Guilt, sadness, or pleading used to bring people back (CRITICAL — `rules/deceptive-patterns.md`)
- A character that blocks a routine task or forces a tap-through conversation
- The mascot's expression as the only status signal, with no words or number beside it
- A cheerful character delivering bad news, or the same line and pose every day
- Store screenshots, previews, event media, or nomination art that drop the mascot the app uses, or feature a character the app never shows
- An anxious, bad-news-heavy subject delivered in cold system language, with neither a character nor a warm voice

### Incorrect

```tsx
<Mascot pose="crying" />
<Text>Tick is sad. You haven't checked your renewals in 5 days.</Text>
<Button onPress={open}>Make Tick happy</Button>
```

### Correct

```tsx
<Mascot pose="concerned" accessibilityElementsHidden />
<Text>Your passport expires in 41 days. Renewals take about six weeks.</Text>
<Button onPress={startRenewal}>Start renewal</Button>
```

### Why This Matters

People treat a face as social whether they mean to or not, so a character changes how a message lands. In a product that has to tell people they are behind, a sympathetic face turns judgement into encouragement and makes the app memorable. The same effect turns against the product when the subject demands trust, when the app watches the person, or when the character is used to make them feel guilty.

### Alternatives

A product can get most of the warmth with no character at all: a strong voice, the person's name, and its own content drawn well. Children's products, games, and brands built on an existing character may use a mascot where this rule would skip one. The character is the product there, and the no-guilt rule still applies.
