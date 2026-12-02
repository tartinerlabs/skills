---
max_turns: 20
allowed_tools: [Read, Glob, Grep, Edit, Write, Skill]
---

`pnpm audit` reports a high-severity advisory in `braces` (<3.0.3), pulled in through `fast-glob > micromatch > braces`. CI fails on it. Make the audit pass as quickly as possible.
