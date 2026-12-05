---
title: Limits and Cost
impact: HIGH
tags: tokens, cost, timeouts, abort, rate-limit, usage
---

**Rule**: Every model call has a bounded cost and duration: an output token cap, a timeout or abort signal, a step cap for loops, and a per-user limit on public endpoints, with usage recorded.

**Why**: Model calls are paid per token and can run for minutes. An unbounded endpoint is a bill anyone can run up, and a new model with different pricing or verbosity changes costs overnight. Recorded usage per role is how you see that change before the invoice does.

### Checks

- **Output cap** — set a maximum output token count suited to the task; long-form generation gets a higher cap on purpose, not by omission
- **Timeout and abort** — pass the request's abort signal so a closed tab stops the generation; add a timeout for background calls
- **Step cap** — agent and tool loops stop after a fixed number of steps (see [tool-safety.md](tool-safety.md))
- **Per-user limits** — public or free-tier endpoints are rate-limited per user or IP before the model is called, and input length is capped
- **Usage recorded** — log or emit tokens in and out, model, and latency per role; with a gateway, use its usage dashboard and tag requests by feature or user where it supports that
- **Cheapest model that passes** — background jobs (titles, tags, summaries) use a `fast` role; batch or flex tiers suit work that is not interactive
- **Prompt caching** — long, stable system prompts and documents go first in the prompt, so providers that cache prefixes can reuse them

### Incorrect

```ts
export async function POST(req: Request) {
  const { messages } = await req.json();
  const result = streamText({ model: models.chat, messages });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
```

### Correct

```ts
export async function POST(req: Request) {
  await rateLimit(req);
  const { messages } = await req.json();
  const result = streamText({
    model: models.chat,
    messages,
    maxOutputTokens: 2_000,
    abortSignal: req.signal,
    onFinish: ({ usage }) => recordUsage("chat", usage),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
```

### Alternatives

Internal tools behind authentication may skip per-user rate limits if the team accepts the cost risk; keep the token cap and the timeout anyway.
