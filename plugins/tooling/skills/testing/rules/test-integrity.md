---
title: Test Integrity
impact: HIGH
tags: integrity, regression, bug-fix, determinism, isolation, failing-tests
---

**Rule**: Tests are the specification of expected behaviour. Make the code meet them instead of bending them to fit the code, and keep them trustworthy enough that a pass means something.

### Fix the Code, Not the Test

When a test fails, start from the view that the test is right and the implementation is wrong. Do not edit a test just to make it pass: changing an expected value, loosening an assertion, adding a skip, widening a mock, or deleting the case. A test that is bent to fit the code no longer checks anything, and the bug it caught ships anyway.

Keep existing behaviour unless the request is to change it. Change a test only when it is the thing that is wrong:

- **The requested change alters the behaviour** the test pins down, such as a new return shape or a renamed field. Update the test to the new behaviour, and nothing more
- **The test itself has a bug**: a wrong fixture, an incorrect expected value, or a race in the setup
- **The test is coupled to implementation details** that a behaviour-preserving refactor legitimately moved (see `rules/test-quality.md` → Test Behaviour, Not Implementation)

In each case, say which test you changed and why, so the change can be reviewed rather than slipping through. When it is unclear whether the test or the code is wrong, ask before touching the test.

#### Incorrect

```ts
// Implementation now returns '$9.9' — test edited to match
expect(formatPrice(9.99)).toBe('$9.9');
```

#### Correct

```ts
// Test unchanged; formatPrice fixed to pad to two decimals
expect(formatPrice(9.99)).toBe('$9.99');
```

### Regression Test First for Bug Fixes

When fixing a bug, write a test that reproduces it before changing the implementation:

1. **Write the regression test** against the behaviour the bug breaks
2. **Run it and confirm it fails for the expected reason**: the assertion about the bug, not a typo, a missing import, or a setup error. A test that fails for the wrong reason proves nothing about the fix
3. **Fix the underlying cause**, not the symptom. Special-casing the exact input from the report, or catching and swallowing the error, makes the test pass while the bug survives in every neighbouring case
4. **Run it again and confirm it passes**, along with the rest of the affected suite

Skip the test-first step only when reproducing the bug in a test is impractical, such as a timing issue in third-party code or a bug that only appears in a deployed environment. Say so, and describe how the fix was verified instead.

### Deterministic and Isolated

A test that passes or fails depending on when, where, or in what order it runs cannot be trusted either way.

- **Control time, randomness, and locale**: inject a clock or use the runner's fake timers, seed random generators, and pass locale and time zone explicitly rather than reading the machine's
- **Keep tests independent**: each test sets up its own state and does not rely on another test running first. Reset shared state between tests
- **Avoid real network and real sleeps** in unit tests. Fake the boundary you own, and wait on a condition rather than a fixed delay
- **Make assertions meaningful**: assert on the specific value or outcome. `toBeDefined()` or "did not throw" alone rarely proves the behaviour

A flaky test is a bug in the test, so fixing its non-determinism is a legitimate test change under the rules above. Retrying it until it passes is not.
