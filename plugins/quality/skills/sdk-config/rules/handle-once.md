---
title: Handle the Failure Once
impact: HIGH
tags: error-handling, fallback, logging, try-catch
---

**Rule**: Once the guard is gone, handle the SDK's failure in one place — the call site or the boundary above it — with a logged warning and a fallback.

### Why This Matters

The guard used to turn "no credentials" into a quiet fallback. Without it, the SDK's error has to land somewhere on purpose, or a missing token in a preview build becomes a 500. One handler at the boundary covers missing credentials, expired tokens and network failures alike, so the code has a single path for "the service is unavailable" instead of one for the environment and another for everything else. Logging the error keeps the SDK's message — which usually names the missing variable or the fix — visible in the logs.

### Checks

- **One handler** — a `try`/`catch` (or `.catch`) around the SDK call or the function that owns it; not one per helper in the chain
- **Warn, don't hide** — log at warning level with the error, then return the fallback; an empty `catch` turns a misconfigured production deploy into silent missing data
- **Don't match on messages** — branch on an exported error class or code if the SDK has one; otherwise treat any failure as "unavailable". Error message text changes between versions
- **Reuse existing handling** — if the route or job already catches errors and falls back, the removed guard needs no new code

### Incorrect

```ts
try {
  const token = await getToken();
  return await fetchMetrics(token);
} catch {
  return [];
}
```

### Correct

```ts
try {
  const token = await getToken();
  return await fetchMetrics(token);
} catch (error) {
  console.warn("Metrics unavailable, returning empty list", error);
  return [];
}
```

### Alternatives

Let the error propagate when the feature cannot work without the service — a payment call, an authenticated write — so the failure is loud and the caller decides. Where a warning on every request in local development is too noisy, log once per process or at debug level outside production.
