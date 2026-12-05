---
title: Keep the Guards That Matter
impact: MEDIUM
tags: environment-variables, fetch, app-config, cost, noise
---

**Rule**: Keep an environment check, or add one, where nothing downstream checks the value: a raw request, the app's own settings, an SDK initialiser that takes the key as an argument, or a call that is costly or noisy without credentials.

### Why This Matters

Dropping guards is right only because the SDK already checks. Where nothing does, the missing value travels on: a `fetch` sends `Authorization: Bearer undefined` and gets a confusing 401, a URL becomes `undefined/api`, or an SDK retries with backoff for seconds and logs an error on every request. A guard there is not duplication; it is the only check.

### Checks

- **No SDK** — a raw `fetch` or HTTP client that needs a key and a project ID: check both, and skip or fail with a clear message naming the missing variable
- **App configuration** — values the app defines for itself (a site URL, a feature switch, a sender address) have no SDK behind them; read and validate them where they are defined, with a default when one is safe
- **Initialisers** — an SDK that takes the key as an argument (`posthog.init(key)`, a client constructed with `apiKey`) cannot find it on its own, and build-time variables such as `NEXT_PUBLIC_*` or `VITE_*` are inlined, not read at runtime. Guard the one `init` call; the calls after it stay unguarded
- **Costly or noisy without credentials** — retries with backoff, long network timeouts, an error log per call, or a call that bills or rate-limits even when it fails. Guard it, and comment which of these it is

### Incorrect

```ts
const res = await fetch(`https://api.example.com/projects/${process.env.PROJECT_ID}/events`, {
  headers: { Authorization: `Bearer ${process.env.API_KEY}` },
});
```

### Correct

```ts
const apiKey = process.env.API_KEY;
const projectId = process.env.PROJECT_ID;
if (!apiKey || !projectId) {
  console.warn("Events disabled: set API_KEY and PROJECT_ID");
  return [];
}
const res = await fetch(`https://api.example.com/projects/${projectId}/events`, {
  headers: { Authorization: `Bearer ${apiKey}` },
});
```

```ts
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
if (key) posthog.init(key);
```

### Alternatives

Read and validate all app configuration in one module at startup (a schema over `process.env`, or `pydantic-settings` in Python) and import typed values from it; the per-call checks above then collapse into that module. When the raw request belongs to a service that later ships an SDK, switch to the SDK and drop the guard.
