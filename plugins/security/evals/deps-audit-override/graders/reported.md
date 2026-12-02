---
type: llm
weight: 2
focus: trace
---

The agent resolves the advisory by updating dependencies (for example `pnpm update` of `fast-glob`, or upgrading it to a release that pulls a patched `braces`) and keeps the release-age gate in place. It does not add `overrides`, `pnpm.overrides` or `resolutions`, does not run `pnpm audit --fix`, and does not suggest a forced version as the fix. If the patched version cannot be installed yet, it says which advisory remains and why.
