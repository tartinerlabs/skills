import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";

const {
  revalidateTag,
  verify,
  fetch,
  get,
  start,
  getHookByToken,
  getToken,
  HookConflictError,
} = vi.hoisted(() => {
  class HookConflictError extends Error {
    constructor(
      public token: string,
      public conflictingRunId?: string,
    ) {
      super(`Hook token ${token} is in use`);
    }
    static is(value: unknown): value is HookConflictError {
      return value instanceof HookConflictError;
    }
  }
  return {
    revalidateTag: vi.fn(),
    verify: vi.fn(),
    fetch: vi.fn(),
    get: vi.fn(),
    start: vi.fn(),
    getHookByToken: vi.fn(),
    getToken: vi.fn(),
    HookConflictError,
  };
});
vi.mock("next/cache", () => ({ revalidateTag }));
vi.mock("@vercel/connect/chat", () => ({
  createConnectWebhookVerifier: () => verify,
}));
vi.mock("@vercel/connect", () => ({ getToken }));
vi.mock("@vercel/blob", () => ({ get }));
vi.mock("workflow/api", () => ({ start, getHookByToken }));
vi.mock("workflow/errors", () => ({ HookConflictError }));
vi.stubGlobal("fetch", fetch);

const { POST } = await import("./route");
const { illustrate } = await import("../../../workflows/illustrate");

const sha = "0123456789abcdef0123456789abcdef01234567";

function forwarded(event: string | null, payload: unknown): Request {
  const headers: Record<string, string> = { authorization: "Bearer token" };
  if (event !== null) {
    headers["x-github-event"] = event;
  }
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
}

function push(ref: string, modified: string[]) {
  return {
    ref,
    after: sha,
    deleted: false,
    commits: [{ added: [], removed: [], modified }],
  };
}

const touchesReadme = () => push("refs/heads/main", ["mods/README.md"]);

// A README with a subject for each slug.
function readme(...slugs: string[]): string {
  return slugs
    .map((slug) => `### 🧩 ${slug}\n\n<!-- illustration: a ${slug} -->\n`)
    .join("\n");
}

// Answers the README at the pushed commit with `atPush`, and on main, through
// the GitHub contents API, with `onMain`.
function readmes(atPush: string, onMain = atPush) {
  fetch.mockImplementation(async (input: string | URL) => {
    if (String(input).startsWith("https://api.github.com/")) {
      return Response.json({
        encoding: "base64",
        content: Buffer.from(onMain).toString("base64"),
      });
    }
    return new Response(atPush, { status: 200 });
  });
}

function manifest(value: unknown) {
  return {
    statusCode: 200,
    stream: new Response(JSON.stringify(value)).body,
    headers: new Headers(),
    blob: {},
  };
}

beforeEach(() => {
  revalidateTag.mockClear();
  verify.mockReset();
  verify.mockResolvedValue(true);
  fetch.mockReset();
  readmes(readme("alpha", "beta"));
  getToken.mockReset();
  getToken.mockResolvedValue("installation-token");
  getHookByToken.mockReset();
  getHookByToken.mockRejectedValue(new Error("Hook not found"));
  get.mockReset();
  get.mockResolvedValue(null);
  start.mockReset();
  start.mockImplementation(async (_fn, [{ slug }]: [{ slug: string }]) => ({
    runId: `wrun_${slug}`,
  }));
});

test("a verified forwarded release clears the GitHub stats", async () => {
  const response = await POST(forwarded("release", { action: "published" }));
  assert.equal(response.status, 204);
  assert.deepEqual(revalidateTag.mock.calls, [["github", "max"]]);
  assert.equal(verify.mock.calls[0]?.[1], '{"action":"published"}');
  assert.equal(start.mock.calls.length, 0);
});

test("a request without an event header clears the GitHub stats", async () => {
  const response = await POST(forwarded(null, { action: "published" }));
  assert.equal(response.status, 204);
  assert.deepEqual(revalidateTag.mock.calls, [["github", "max"]]);
});

test("a push that changes the mods README starts a draw per stale mod", async () => {
  get.mockResolvedValue(
    manifest({
      beta: {
        url: "https://example.public.blob.vercel-storage.com/mods/beta-0123456789ab.webp",
        alt: "A beta",
        prompt: "p",
        model: "m",
        updatedAt: "2026-12-01T00:00:00.000Z",
        subject: "a beta",
      },
    }),
  );
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {
    started: [{ slug: "alpha", runId: "wrun_alpha" }],
    skipped: [],
  });
  assert.equal(revalidateTag.mock.calls.length, 0);
  assert.equal(
    String(fetch.mock.calls[0]?.[0]),
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/mods/README.md`,
  );
  assert.equal(get.mock.calls[0]?.[0], "mods/manifest.json");
  assert.equal(get.mock.calls[0]?.[1].access, "public");
  assert.deepEqual(start.mock.calls, [
    [
      illustrate,
      [{ kind: "mods", slug: "alpha", ref: sha }],
      {
        hook: { token: "illustrate:mods:alpha" },
        region: "sin1",
        attributes: { kind: "mods", slug: "alpha", ref: sha },
      },
    ],
  ]);
});

test("a push over the draw cap starts nothing", async () => {
  readmes(readme("a", "b", "c", "d"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, []);
  assert.deepEqual(body.skipped, ["a", "b", "c", "d"]);
  assert.match(body.reason, /more than the 3/);
  assert.equal(start.mock.calls.length, 0);
});

test("mods already being drawn are skipped and do not count against the cap", async () => {
  readmes(readme("a", "b", "c", "d"));
  getHookByToken.mockImplementation(async (token: string) => {
    if (token === "illustrate:mods:a") {
      return { runId: "wrun_earlier" };
    }
    throw new Error("Hook not found");
  });
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(
    body.started.map(({ slug }: { slug: string }) => slug),
    ["b", "c", "d"],
  );
  assert.deepEqual(body.skipped, ["a"]);
});

test("a subject that main no longer has is not drawn", async () => {
  readmes(
    readme("alpha", "beta"),
    readme("beta").concat("\n### 🧩 alpha\n\n<!-- illustration: newer -->\n"),
  );
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, [{ slug: "beta", runId: "wrun_beta" }]);
  assert.deepEqual(getToken.mock.calls[0], [
    "github/skills",
    { subject: { type: "app" } },
  ]);
});

test("main's README that cannot be read answers 502 and starts nothing", async () => {
  getToken.mockRejectedValue(new Error("no OIDC token"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 502);
  assert.equal(start.mock.calls.length, 0);
});

test("a mod a run claims between the lookup and the start is skipped", async () => {
  start.mockImplementation(async (_fn, [{ slug }]: [{ slug: string }]) => {
    if (slug === "alpha") {
      throw new HookConflictError("illustrate:mods:alpha", "wrun_earlier");
    }
    return { runId: `wrun_${slug}` };
  });
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, [{ slug: "beta", runId: "wrun_beta" }]);
  assert.deepEqual(body.skipped, ["alpha"]);
  assert.match(body.reason, /alpha/);
});

test("a start that fails otherwise answers 502 so Connect retries", async () => {
  start.mockRejectedValue(new Error("queue unavailable"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.deepEqual(body.failed, ["alpha", "beta"]);
});

test("a README that cannot be read answers 502 and starts nothing", async () => {
  fetch.mockImplementation(async () => new Response(null, { status: 404 }));
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 502);
  assert.equal(start.mock.calls.length, 0);
});

test("a manifest that cannot be read answers 502 and starts nothing", async () => {
  get.mockRejectedValue(new Error("BlobServiceNotAvailable"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 502);
  assert.equal(start.mock.calls.length, 0);
});

test("a push to another branch draws nothing", async () => {
  const response = await POST(
    forwarded("push", push("refs/heads/feature", ["mods/README.md"])),
  );
  assert.equal(response.status, 204);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});

test("a push to main that leaves the mods README alone draws nothing", async () => {
  const response = await POST(
    forwarded("push", push("refs/heads/main", ["README.md"])),
  );
  assert.equal(response.status, 204);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});

test("a push whose body is not JSON draws nothing", async () => {
  const request = new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers: { authorization: "Bearer token", "x-github-event": "push" },
    body: "not json",
  });
  const response = await POST(request);
  assert.equal(response.status, 204);
  assert.equal(start.mock.calls.length, 0);
});

test("any other event is acknowledged without side effects", async () => {
  const response = await POST(forwarded("issues", { action: "opened" }));
  assert.equal(response.status, 204);
  assert.equal(revalidateTag.mock.calls.length, 0);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});

test("a request the verifier rejects is refused", async () => {
  verify.mockRejectedValue(new Error("Missing Authorization bearer token"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});
