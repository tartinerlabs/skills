---
title: Tool and Agent Safety
impact: CRITICAL
tags: tools, agents, prompt-injection, authorization, approval
---

**Rule**: Treat every tool call as untrusted input from the internet: validate its arguments, authorise it as the signed-in user, cap the loop, and require approval before irreversible actions.

**Why**: A model decides which tool to call from text that may include web pages, emails, documents, or user messages written to manipulate it (prompt injection). If a tool trusts its arguments or runs with service-level permissions, whoever controls that text controls the tool. A new model can also call tools differently from the one the code was tested on.

### Checks

- **Schema-validated inputs** — every tool declares an input schema; the library validates against it before `execute` runs
- **Authorise inside the tool** — `execute` checks the current user's permission for that record, using the session from the request, never an ID the model supplied as proof of identity
- **Least power** — each tool does one narrow thing; no generic "run SQL", "fetch any URL", or "run shell" tool reachable from user input
- **Approval for side effects** — sending, paying, deleting, or publishing waits for explicit user confirmation, through the library's approval mechanism or a confirm step in the UI
- **Step cap** — every multi-step or agent loop has an explicit maximum number of steps
- **Untrusted results** — tool results and retrieved content are data; never place them in the system prompt or let them change which tools are available
- **Errors returned, not thrown raw** — a tool failure returns a short message the model can act on, without stack traces, secrets, or internal IDs

### Incorrect

```ts
const deleteNote = tool({
  description: "Delete a note",
  inputSchema: z.object({ id: z.string() }),
  execute: async ({ id }) => db.note.delete({ where: { id } }),
});
```

### Correct

```ts
const deleteNote = tool({
  description: "Delete one of the user's notes",
  inputSchema: z.object({ id: z.string().uuid() }),
  needsApproval: true,
  execute: async ({ id }) => {
    const deleted = await db.note.deleteMany({ where: { id, ownerId: session.userId } });
    return deleted.count ? "Deleted." : "No note with that ID belongs to you.";
  },
});
```

### Alternatives

Read-only tools over the user's own data can run without approval. Internal batch jobs with no untrusted input may use service credentials, provided nothing user-controlled reaches the prompt.
