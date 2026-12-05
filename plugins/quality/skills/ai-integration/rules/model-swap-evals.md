---
title: Tests and Evals for Model Swaps
impact: MEDIUM
tags: tests, evals, mocks, model-swap, regression
---

**Rule**: Unit tests use a mock model and never call a provider; a small eval set with fixed inputs decides whether a new model may replace an old one.

**Why**: Tests that hit a real model are slow, cost money, and fail at random. But mocks prove only your code, not the model — and a newer, "better" model can still break your schema, call tools differently, or change tone. A short eval run against the registry's override turns "should we switch?" into a comparison instead of a guess.

### Checks

- **Mock in unit tests** — use the library's mock or test model to return fixed text, objects, tool calls, and stream chunks; assert on your code's handling, including errors and empty output
- **No keys in CI tests** — the unit test suite runs with no provider or gateway credential set
- **Eval set per role** — 10–30 real, anonymised inputs per role with a check each: schema validity, an expected tool call, required facts present, length, or a rubric scored by a model
- **Run against the override** — evals read the role's model from the environment override in [model-registry.md](model-registry.md), so the candidate runs with no code change
- **Compare, then swap** — record pass rate, cost, and latency for the current and candidate model; the swap PR changes the registry default and includes those numbers
- **Fallbacks too** — run the evals on each fallback model, since it serves real traffic during an outage

### Incorrect

```ts
test("summarises", async () => {
  const text = await summarise(article); // calls the real model
  expect(text).toContain("Paris");
});
```

### Correct

```ts
test("summarise returns the model's text trimmed", async () => {
  const model = mockModel({ text: "  A short summary.  " });
  expect(await summarise(article, { model })).toBe("A short summary.");
});

// evals/summarise.eval.ts — run with AI_MODEL_FAST=<candidate> pnpm eval
```

### Alternatives

An eval platform (Braintrust, Langfuse, Promptfoo, the gateway's own tooling) can hold the eval set and scores; the rule is that a swap is measured, not which tool measures it. A prototype with one user may swap by trying it, but keep the mock-based unit tests.
