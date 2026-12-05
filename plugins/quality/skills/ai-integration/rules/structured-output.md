---
title: Validated Structured Output
impact: HIGH
tags: structured-output, schema, json, zod, validation
---

**Rule**: When code consumes model output as data, request it with a schema through the library's structured-output API and use the validated result.

**Why**: `JSON.parse` on free text works on the model it was tested with and breaks on the next one, which wraps JSON in prose or a code fence, renames a field, or returns a number as a string. A schema makes the contract explicit, lets the provider constrain generation where it can, and turns a silent bad value into a caught error. It is also what makes a model swap safe to try.

### Checks

- **Schema in code** — one schema (Zod, Valibot, JSON Schema, Pydantic) per output shape, shared with the types that consume it
- **Library API, not parsing** — use the library's structured-output option; no regex or `JSON.parse` over model text
- **Describe fields** — field descriptions in the schema guide the model better than prose in the prompt, and survive prompt edits
- **Handle failure** — a validation failure is caught and handled (retry once, fall back, or show an error); it never reaches storage or the UI as partial data
- **Keep schemas portable** — some providers reject certain constructs (unions, `default`, very deep nesting); prefer flat objects, enums, and required fields with nullable values, and test the schema on the fallback models too

### Incorrect

```ts
const { text } = await generateText({ model: models.fast, prompt: `Return JSON with title and tags for: ${post}` });
const meta = JSON.parse(text);
```

### Correct

```ts
const Meta = z.object({
  title: z.string().describe("Under 60 characters"),
  tags: z.array(z.string()).max(5),
});

const { output } = await generateText({
  model: models.fast,
  output: Output.object({ schema: Meta }),
  prompt: `Title and tags for: ${post}`,
});
```

### Alternatives

Free text is right when a person reads the output directly. For a single enum choice (a classifier), the library's choice or enum output mode is lighter than an object schema.
