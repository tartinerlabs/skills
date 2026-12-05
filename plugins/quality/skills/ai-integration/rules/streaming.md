---
title: Streaming
impact: MEDIUM
tags: streaming, chat, ui, errors, abort
---

**Rule**: Stream generations a person waits for, and handle errors and cancellation inside the stream.

**Why**: A full response can take tens of seconds; streaming shows the first words in under one, which is the difference between "fast" and "broken" to a user. A stream also fails differently: once headers are sent, an error cannot become a status code, so it must be sent and shown as part of the stream.

### Checks

- **Stream user-facing text** — chat and long answers stream; background jobs and structured data consumed by code use the non-streaming call
- **Use the library's protocol** — return the library's stream response and consume it with its client helper rather than parsing raw chunks by hand
- **Errors in the stream** — log the full error on the server, send the client a generic message, and render it in the UI; never stream raw provider errors to users
- **Cancellation** — the UI offers stop, and the server passes the request's abort signal so stopping ends the paid generation (see [limits-and-cost.md](limits-and-cost.md))
- **Default runtime** — streaming works on standard Node.js serverless functions; no special edge runtime is needed
- **Persist on finish** — save the completed message in the finish callback, not from partial chunks

### Incorrect

```ts
const { text } = await generateText({ model: models.chat, messages });
return Response.json({ text });
```

### Correct

```ts
const result = streamText({
  model: models.chat,
  messages,
  abortSignal: req.signal,
  onError: ({ error }) => logger.error(error),
  onFinish: ({ text }) => saveMessage(chatId, text),
});
return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
```

### Alternatives

Short structured responses (a classification, a few fields) can return whole when they complete in about a second. Streaming partial structured output suits forms or previews that fill in as fields arrive.
