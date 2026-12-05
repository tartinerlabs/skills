# Vercel AI SDK with AI Gateway

The AI SDK changes between majors (AI SDK 7 needs Node.js 22+ and ESM). Read the installed version in `package.json` and check `node_modules/ai/docs/` before relying on an API name below.

## Models as Strings

With AI Gateway, a model is a plain `"provider/model"` string; no provider package is needed. This is what makes the registry in [../rules/model-registry.md](../rules/model-registry.md) a one-line swap.

Pass the parsed, typed value from the registry; never `process.env` directly:

```ts
streamText({ model: models.chat, messages });
embed({ model: models.embedding, value });
```

- **Current IDs**: `curl -s https://ai-gateway.vercel.sh/v1/models | jq -r '.data[].id'` — read the whole list, not the head, since new models are not always last. Gateway IDs use dots in versions (`claude-sonnet-5.5`), unlike some provider-native IDs
- **Types are hints, not checks**: `GatewayModelId` from `ai` is the known IDs plus any string, so it gives editor autocomplete but a typo still compiles, and it says nothing about environment variables. Parse the overrides with a schema at startup (see [../rules/model-registry.md](../rules/model-registry.md)), and check every registry value against `/v1/models` in CI or the eval script, never per request
- **Capabilities and options**: each model's entry in `/v1/models` lists its context window, pricing, tags (`vision`, `tool-use`, …), and supported reasoning options; check them when swapping

## Fallbacks and Routing

```ts
streamText({
  model: models.chat,
  providerOptions: { gateway: { models: [...models.chatFallbacks] } },
  messages,
});
```

`models` lists fallback models tried in order after the primary fails on every eligible provider. `order` and `only` control providers for one model; add them only for a stated requirement, since they reduce failover.

## Authentication

- **On Vercel**: OIDC — deployments receive `VERCEL_OIDC_TOKEN`; locally, `vercel link` then `vercel env pull`. No key to rotate
- **Elsewhere** (CI, other hosts, scripts): `AI_GATEWAY_API_KEY` in a server-side environment variable
- **Bring your own key**: provider keys go in the gateway's BYOK configuration, not in app code

## The Rules in AI SDK Terms

| Rule | AI SDK API |
|---|---|
| Structured output | `generateText` / `streamText` with `output: Output.object({ schema })` (`generateObject` and `streamObject` are deprecated) |
| Tools | `tool({ description, inputSchema, execute })`; `needsApproval` for side effects |
| Step cap | `stopWhen: isStepCount(n)` (`stepCountIs` in AI SDK 5–6); `ToolLoopAgent` for reusable agents |
| Output cap | `maxOutputTokens` |
| Cancellation | `abortSignal: req.signal` |
| Usage | `onFinish: ({ usage }) => …`; per-model cost in the AI Gateway dashboard |
| Portable reasoning | top-level `reasoning` option; a provider-specific reasoning setting in `providerOptions` overrides it |
| Streaming to a UI | `createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) })` with `useChat` on the client |
| Tests | `MockLanguageModelV4` and `simulateReadableStream` from `ai/test` (the version suffix follows the AI SDK major) |

## Durable Agents

Long-running or resumable agents belong in a workflow runtime (Vercel Workflow with `WorkflowAgent` from `@ai-sdk/workflow`, or the project's existing queue). The model registry and rules above still apply to each step.
