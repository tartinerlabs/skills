---
title: Release notes
impact: HIGH
tags: release-notes, whats-new, plain-language
---

**Rule**: Keep one set of release notes per version, where the project's users read them. Write a change's line in the same commit as the change, in plain language, and copy that text everywhere else notes appear.

### One source

Decide where the notes live from who reads them: the store's What's New for an app, the forge release or a changelog file for a package. The project type's reference names the place. Every other copy (testers' notes, the forge release, an in-app screen) is made from that one, never written separately: each hand-written copy is one more place to drift.

Earlier versions' notes stay at their tags and in the forge's releases; no archive folder is needed.

### Same commit as the change

A commit that adds or changes something users would notice also updates the notes. Never follow up with a commit that only adds the note: by then the detail is gone, and a build in between reaches testers without it.

- Reread the whole list each time and edit it as the work changes: merge into an existing line, and remove a line when the change is undone.
- Keep it to about a dozen lines. Leave small fixes to one closing line ("This update also has many small fixes.").
- Open with one sentence that names the version's main change, then the list.
- Write for the people who use it: short active sentences, everyday words, one idea each, no code names, ticket numbers or internal terms. A library's users are developers, so its notes may name APIs, but still not internals.

### Incorrect

```text
- Refactor the sync engine to batch writes (#412)
- Fix crash in the import parser when the file is empty
- Bump the analytics SDK
```

Developer notes: users learn nothing about what changed for them.

### Correct

```text
This update makes sync faster and adds search.

- Changes you make on one device now appear on your other devices within seconds.
- You can now search everything you have saved.

This update also has many small fixes.
```

### Why This Matters

Users decide from the notes whether an update is worth opening, and reviewers read them against the build. Writing the line with the change keeps it accurate, spreads the writing over the version, and means every test build already says what to look at. One source means no two places can disagree.

### Alternatives

Notes generated from commits or pull request titles suit a project whose users are its contributors; they still need a plain summary at the top. A first release has no "what's new"; describe the product instead.
