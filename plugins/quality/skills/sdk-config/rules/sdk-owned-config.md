---
title: Let the SDK Own Its Config
impact: HIGH
tags: environment-variables, credentials, oidc, sdk, duplication
---

**Rule**: When an SDK finds its own credentials and fails fast or does nothing without them, call it without checking the environment first.

### Why This Matters

An SDK's credential lookup is usually wider than the check in front of it. The Vercel OIDC helpers read `VERCEL_OIDC_TOKEN`, then a token file, then refresh from a linked project; the AWS SDK walks environment variables, shared profiles, SSO and instance roles. A guard on one or two variables copies part of that chain: it skips calls that would have worked (a local `vc link`, an AWS profile), it goes stale when the SDK adds a source, and it swallows the SDK's own error message, which usually says exactly what to fix.

### Checks

- **Token helpers** — `getVercelOidcToken()` from `@vercel/oidc`, and helpers built on it such as `@vercel/connect`'s `getToken()`, throw at once when no token can be found. Call them inside the existing error handling; no `VERCEL` or `VERCEL_OIDC_TOKEN` check
- **Cloud clients** — AWS SDK v3 clients build without credentials and reject the first call with a credentials error. Create the client and handle that rejection; no `AWS_ACCESS_KEY_ID` check
- **Client analytics** — `posthog-js` returns from `capture` without sending anything until `init` has run. Guard the one `init` call on the key (see [keep-real-guards.md](keep-real-guards.md)); every `capture` after it needs no check
- **Confirm per SDK and version** — read the package's docs or source before removing a guard; behaviour without credentials is not part of most SDKs' stable contract

### Incorrect

```ts
if (process.env.VERCEL === undefined && process.env.VERCEL_OIDC_TOKEN === undefined) {
  return fallback();
}
const token = await getVercelOidcToken();
```

```ts
if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  posthog.capture("signup_completed");
}
```

### Correct

```ts
try {
  const token = await getVercelOidcToken();
  return await loadWith(token);
} catch (error) {
  console.warn("Metrics unavailable, using fallback", error);
  return fallback();
}
```

```ts
posthog.capture("signup_completed");
```

### Alternatives

Keep a check when the SDK's behaviour without credentials is slow, noisy, or billed (see [keep-real-guards.md](keep-real-guards.md)), or when you cannot confirm what it does and the call is on a hot path; say so in a comment. A single startup check that validates the whole environment is also fine: it fails once, at boot, instead of copying logic into each call site.
