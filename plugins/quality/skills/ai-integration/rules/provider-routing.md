---
title: Provider-Agnostic Routing
impact: HIGH
tags: gateway, providers, fallbacks, credentials, provider-options
---

**Rule**: Route model calls through one provider-agnostic layer — an AI gateway, or the library's own model abstraction — and keep provider-specific code at its edge.

**Why**: Direct provider packages tie each call to one vendor's package, key, and options. A gateway turns a provider change into a string change, adds fallbacks when a provider is down, and puts usage and cost for every model in one place. Code written against one vendor's quirks breaks silently when the model is swapped.

### Checks

- **One way in** — feature code passes a model from the registry and never imports a provider package; the provider choice is a property of the model string or the registry
- **Fallbacks** — user-facing calls name at least one fallback model, ideally on another provider, through the gateway's fallback option, so an outage degrades rather than fails
- **Provider options isolated** — vendor-specific settings (reasoning budgets, cache control, safety settings) sit next to the model in the registry or a helper keyed by provider, not inline in feature code. Read the model's supported options from the live model list; they are not portable between providers
- **Credentials server-side** — keys live in server environment variables, never in a client bundle or a public variable prefix (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`). Prefer short-lived platform tokens (such as OIDC) where the host offers them, and one gateway credential over one key per provider
- **No hidden pinning** — provider ordering or allow-lists are added only for a stated requirement (data residency, a contract), with a comment naming it, since each one removes failover

### Incorrect

```ts
import { anthropic } from "@ai-sdk/anthropic";

const result = streamText({
  model: anthropic("claude-sonnet-4-5"),
  providerOptions: { anthropic: { thinking: { type: "enabled", budgetTokens: 8000 } } },
  messages,
});
```

### Correct

```ts
const result = streamText({
  model: models.chat,
  providerOptions: { gateway: { models: models.chatFallbacks } },
  messages,
});
```

### Alternatives

Use a provider package directly when you need a feature no gateway exposes yet, or when policy forbids a gateway; keep it behind the registry so only one file knows. A self-hosted proxy (LiteLLM, OpenRouter, a cloud vendor's gateway) is an equal choice to Vercel AI Gateway — the rule is the single layer, not the product.
