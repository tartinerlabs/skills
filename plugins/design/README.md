# design

Design skills — UX psychology, visual design, logo design, link previews, video, accessibility, Apple featuring readiness, and App Store regional pricing for web, SaaS, and mobile apps.

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/design:ux-psychology` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [ux-psychology](skills/ux-psychology) | Apply research-backed UX psychology (Hick, Fitts, cognitive load, Gestalt, defaults, reciprocity) while building screens and flows, or audit them on request — detects web/SaaS, Apple platforms, Android, and React Native/Expo |
| [visual-design](skills/visual-design) | Pick a visual direction and apply it as tokens — colour, typography, spacing, surfaces, buttons, icons, and imagery — while building screens, or audit code, screenshots, and mockups on request — for web, Apple platforms, Android, and React Native/Expo |
| [logo-design](skills/logo-design) | Write the brief, draw logo concepts as SVG, review existing marks, and export the favicon, app icon, and social image set — for web, Apple platforms, Android, and React Native/Expo |
| [link-previews](skills/link-previews) | Set up and review link previews: Open Graph and X card tags, the preview image, titles and descriptions, animated previews with `og:video`, and stale previews — for any website, with Next.js specifics |
| [video](skills/video) | Make and review videos written in code — offers the official Remotion or HyperFrames skills first, then covers the story, hook, pacing, transitions, aspect ratios and safe zones, burned-in captions, audio levels, and checking the render |
| [accessibility](skills/accessibility) | Build and audit accessible UI mapped to WCAG 2.2 AA — screen readers, keyboard and focus, contrast, text scaling, reduced motion, targets, forms, and media — for web, Apple platforms, Android, and React Native/Expo |
| [apple-featuring](skills/apple-featuring) | Review an Apple platform app's readiness for App Store featuring and the Apple Design Awards, and plan the featuring nomination in App Store Connect |
| [regional-pricing](skills/regional-pricing) | Set App Store prices country by country from what similar apps charge, with purchasing power as a fallback, and measure whether the change raised revenue |

## Agents

Claude Code only. Claude hands whole-app audits to these agents on its own; to start one yourself, mention it by its full name, for example `@agent-design:ux-audit audit the onboarding flow`.

| Agent | Description |
|-------|-------------|
| [a11y-audit](agents/a11y-audit.md) | Use proactively for a whole-app, multi-screen, or pre-release accessibility audit against WCAG 2.2 AA — screen readers, keyboard and focus, contrast, text scaling, and touch targets — instead of running the accessibility skill inline. Read-only: returns an impact-ranked report without editing files. Detects web, Apple platforms, Android, and React Native/Expo. |
| [ux-audit](agents/ux-audit.md) | Use proactively for a whole-app or multi-screen UX audit — confusing flows, friction, sign-up or onboarding drop-off, navigation, forms, pricing, and paywalls — instead of running the ux-psychology skill inline. Read-only: returns a severity-ranked report grounded in UX psychology research without editing files. Detects web/SaaS, Apple platforms, Android, and React Native/Expo. |
| [visual-audit](agents/visual-audit.md) | Use proactively for a whole-app or multi-screen visual design audit or polish pass — colour, typography, spacing, surfaces, buttons, icons, and imagery, including screenshots and mockups — instead of running the visual-design skill inline. Read-only: returns an impact-ranked report without editing files. Detects web/SaaS, Apple platforms, Android, and React Native/Expo. |

## Examples

Ask your agent in plain words, or name the skill:

- "Audit the onboarding flow for UX problems."
- "Make this dashboard look less generic."
- "Check the checkout screen against WCAG 2.2 AA."
- "Design a logo for my app and export the favicon set."
- "Is my iOS app ready to be featured on the App Store?"
- "Set regional prices for my subscription."

## What it runs and sends

- Reads code, screenshots and mockups in your project, and edits UI code when you ask for changes. Audits report first and change nothing until you ask.
- `logo-design` writes SVG files, and exports PNG or ICO files with an image tool already on your machine or in the project.
- `regional-pricing` reads public App Store pages and searches the web for comparable apps' prices. With your access, it reads prices through the `asc` CLI or App Store Connect, and changes them only after your go-ahead.
- The `a11y-audit`, `ux-audit` and `visual-audit` agents are read-only.

## Installation

In Claude Code:

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install design@tartinerlabs
```

For the Claude app, Codex, Cursor, OpenCode, Antigravity and skills.sh, see [Installation](../../README.md#-installation) in the root README.

## Troubleshooting

- **A skill doesn't show up.** Check that the plugin is installed and enabled (`claude plugin list` in Claude Code), then start a new session.
- **The audit agents are missing.** They run in Claude Code only; elsewhere, ask the skill for an audit instead.
- **`regional-pricing` can't read your prices.** Install and sign in to the `asc` CLI, or give it the current prices from App Store Connect.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The plugin collects no data and has no server of its own: no telemetry, no analytics, and nothing stored outside your project. The calls listed under [What it runs and sends](#what-it-runs-and-sends) go to services you already use, under your own login, and those services' privacy policies apply.

## License

MIT
