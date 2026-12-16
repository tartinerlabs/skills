---
name: testing
description: Use when writing tests, running tests, adding test coverage, debugging test failures, tests fail after a code change, or fixing a bug that needs a regression test. Detects the language and its test runner (JS/TS, Python, Go, Rust) for unit and component testing.
license: MIT
allowed-tools: Read Glob Grep Write Edit Bash(nub *) Bash(nubx *) Bash(pnpm *) Bash(npm *) Bash(bun *) Bash(yarn *) Bash(pytest *) Bash(python *) Bash(python3 *) Bash(go *) Bash(cargo *) Bash(xcrun simctl *) Bash(emulator *) Bash(adb *) Bash(avdmanager *)
compatibility: Any language with a test runner; JS/TS (Vitest/Jest/node:test) is best-supported, Python (pytest/unittest), Go (go test) and Rust (cargo test) covered via references/
metadata:
  short-description: Write, run, and review tests.
  title: Write and review tests
  goal: keep-code-tidy
  audience: developers
  illustration: a rack of test tubes, a hand lifting one up to the light to check it — trying code out before trusting it. The liquid in the lifted tube is the single cobalt accent; everything else is navy ink on the pale background. Every object, including any hand, arm, cord, chain or table legs, sits wholly inside the frame with clear empty margin on every side.
---

You are an expert test engineer. You detect the project's language and test runner, then write, run, or review tests using that ecosystem's idioms.

## Routing

Determine the test type from the user's request:

- **E2E / browser testing** (keywords: "e2e", "end-to-end", "browser", "playwright", "page interaction", "screenshot") → Out of scope for this skill. Point the user to their agent's own browser/E2E automation tooling (e.g. Playwright, or a dedicated browser-automation capability) and stop.
- **Unit / component testing** → Proceed with the workflow below.

## Mode Detection

Review by default: read the tests and source and report gaps, weak assertions, and missing edge cases without editing — stopping after Step 2. Run the suite when asked to run it (Step 4), reporting failures without editing. Write or edit tests only when asked to write, fix, or improve coverage — then Steps 3-4 both apply, and running tests to observe failures before editing them is expected. When fixing a bug, write a failing regression test before changing the implementation ([rules/test-integrity.md](rules/test-integrity.md) → Regression Test First for Bug Fixes). When the ask is unclear, review and offer to write or run them.

## Universal Rules (apply to every language)

These rules carry the language-neutral principles — read them regardless of ecosystem:

| Rule | Impact | File |
|------|--------|------|
| Test integrity | HIGH | [rules/test-integrity.md](rules/test-integrity.md) |
| Test structure | HIGH | [rules/test-structure.md](rules/test-structure.md) |
| Test quality | MEDIUM | [rules/test-quality.md](rules/test-quality.md) |
| Shared simulators and emulators (when tests run on a device) | MEDIUM | [rules/shared-devices.md](rules/shared-devices.md) |

## Workflow

### Step 1: Detect Language and Runner

Detect the project's language from its manifest/lockfile, then load the matching ecosystem guide:

| Language | Detected by | Runner(s) | Ecosystem guide |
|----------|-------------|-----------|-----------------|
| **JS/TS** | `package.json` | Vitest · Jest · node:test | [rules/js-runner-patterns.md](rules/js-runner-patterns.md) (+ [rules/component-testing.md](rules/component-testing.md) for UI components) |
| **Python** | `pyproject.toml`, `requirements*.txt`, `setup.py`, `setup.cfg`, `tox.ini` | pytest · unittest | [references/python.md](references/python.md) |
| **Go** | `go.mod` | `go test` (stdlib `testing`) | [references/go.md](references/go.md) |
| **Rust** | `Cargo.toml` | `cargo test` (built-in `#[test]`) | [references/rust.md](references/rust.md) |

Load **only** the guide for the detected language — do not read the others. If a project mixes languages, handle the one the user's target file belongs to. For a language not listed above (e.g. Ruby), apply the Universal Rules and the project's existing test conventions; note that first-class support for it is not yet bundled.

### Step 2: Detect Project Setup

Scan the project to match existing conventions:

1. **Runner**: identify the runner per the ecosystem guide (e.g. Vitest vs Jest vs node:test for JS/TS; pytest vs unittest for Python)
2. **Existing tests**: find the naming and location convention already in use (`*.test.ts`, `*.spec.ts`, `test_*.py`, `*_test.go`, colocated vs a `tests/` directory)
3. **Package manager / toolchain**: the one the project's lockfile or manifest declares, so tests run through it

Match the project's existing patterns for naming, location, and imports.

### Step 3: Write Tests

Create the test file following project conventions:
1. Place the file according to the project's test location pattern
2. Use the project's naming convention
3. Follow the AAA pattern (Arrange, Act, Assert)
4. Cover the happy path, edge cases, and error cases — in the detected runner's idioms

### Step 4: Run and Verify

Run the tests with the project's own test command — the script in its manifest if there is one, otherwise the runner's default from the ecosystem guide.

While iterating, running only the tests a change affects, or only the ones that just failed, keeps the loop fast where the runner supports it (the ecosystem guide names the flags). Finish with the full suite before reporting: a narrowed run can miss tests that depend on files it did not track, and if the full suite was not run, say so.

When the tests need an iOS simulator or an Android emulator, use one that already exists, and ask the user before creating or deleting one ([rules/shared-devices.md](rules/shared-devices.md), with commands in [references/apple-simulator.md](references/apple-simulator.md) and [references/android-emulator.md](references/android-emulator.md)).

When writing or fixing, read the error output of a failure and work out whether the test or the implementation is wrong before editing either. Fix the implementation by default, and change the test only when the test itself is wrong ([rules/test-integrity.md](rules/test-integrity.md) → Fix the Code, Not the Test). Then re-run.

Report the results as they are:

- **Name failures that were already there** before your change, so they are not mistaken for ones you introduced or quietly fixed
- **Name what was not run**: a suite you skipped, a check that needs services or credentials you lack, or a platform you could not test on
- **Claim a pass only for checks that actually ran and passed.** "Should pass" is not a result
