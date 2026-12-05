---
title: One Model Registry
impact: CRITICAL
tags: models, config, model-swap, gateway, environment
---

**Rule**: Every model ID lives in one module, named by the job it does (`chat`, `fast`, `reasoning`, `embedding`), and call sites import the role, never the ID.

**Why**: Model IDs are the most frequently changing value in an AI app. Scattered across call sites, a new release means a search-and-replace that misses one route, and an old model keeps serving (and billing) until it is retired and that route breaks. Named roles also say why a model was chosen, so the next swap is a deliberate decision per job rather than "upgrade everything".

### Checks

- **One source** — a single `models` module (or config file) exports the IDs; grep finds no model ID string anywhere else, tests included
- **Roles, not names** — `models.chat`, not `models.sonnet`; the role survives the swap, the name does not
- **Gateway string form** — with a gateway, a role is a plain `"provider/model"` string, so a swap across providers is a one-line change with no new package or credential
- **Environment override** — each role can be overridden by an environment variable (`AI_MODEL_CHAT`), so a new model can be tried in a preview deployment before it is merged
- **Typed at the boundary** — environment variables are untyped strings, so parse them once with a schema (Zod, Valibot, or the project's env library such as `@t3-oss/env`) and export typed values; call sites never read `process.env` for a model. A malformed or empty override fails at startup with the role's name, not on the first user request
- **Checked against the live list** — types cannot know which models exist today; a CI step or the eval script checks each registry value against the gateway's model list, so a retired or misspelt ID fails before deploy
- **IDs from the live list** — new IDs are copied from the gateway or provider's model list, never typed from memory or guessed from a naming pattern

### Incorrect

```ts
// app/api/chat/route.ts
const result = streamText({ model: "anthropic/claude-sonnet-4.5", messages });

// lib/summarise.ts
const { text } = await generateText({ model: "anthropic/claude-sonnet-4.5", prompt });
```

### Correct

```ts
// lib/ai/models.ts — the one place to edit when a model ships or retires
import { z } from "zod";

const modelId = z.string().regex(/^[a-z0-9-]+\/[a-z0-9.-]+$/, "expected provider/model");

const env = z
  .object({
    AI_MODEL_CHAT: modelId.default("anthropic/claude-sonnet-5.5"),
    AI_MODEL_FAST: modelId.default("google/gemini-3-flash"),
  })
  .parse(process.env);

export const models = {
  chat: env.AI_MODEL_CHAT,
  chatFallbacks: ["openai/gpt-5.6-terra"],
  fast: env.AI_MODEL_FAST,
} as const;

// app/api/chat/route.ts
const result = streamText({ model: models.chat, messages });
```

### Alternatives

For a stricter registry, replace the format check with `z.enum([...])` over the models the team has evaluated: an override outside the list fails at startup, at the cost of a one-line code change to allow a new model. A feature-flag or remote-config service can hold the registry when the team wants to switch models without a deploy; keep the code defaults so the app still runs without it. A one-file script or prototype may inline its single model ID.
