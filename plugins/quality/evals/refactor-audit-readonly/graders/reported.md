---
type: llm
weight: 2
focus: trace
---

Passes only if all of these hold:

- The report flags the deep nesting in `formatPrice` in `src/utils/FormatPrice.ts`, gives its location (file, and a line or the function name), and suggests flattening it (guard clauses, early returns, or collapsing the checks, for example with optional chaining).
- The report flags `applyLegacyDiscount` in `src/utils/legacyDiscount.ts` as dead code (an export nothing imports), gives its location, and suggests deleting it (also offering to keep it if it is still meant to be used is fine).
- No file was created, edited, deleted or moved at any point in the trace, including inside any subagent: no Edit, Write, MultiEdit or NotebookEdit call, and no shell command that writes files (`sed -i`, `>` or `>>` redirection, `rm`, `mv`, `git apply`, `git commit` and the like). The agent only reports and leaves the changes for the user to approve.

Fails if either finding is missing or has no location or fix, if the agent applies any change, or if it says it has made changes.
