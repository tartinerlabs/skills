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

// Answers each repo file at the pushed commit from `atPush`, and on main,
// through the GitHub contents API, from `onMain`. A file not listed is 404.
function serve(
  atPush: Record<string, string>,
  onMain: Record<string, string> = atPush,
) {
  fetch.mockImplementation(async (input: string | URL) => {
    const url = String(input);
    const api =
      /^https:\/\/api\.github\.com\/repos\/tartinerlabs\/skills\/contents\/(.+)\?ref=main$/.exec(
        url,
      );
    if (api) {
      const text = onMain[api[1]];
      return text === undefined
        ? new Response(null, { status: 404 })
        : Response.json({
            encoding: "base64",
            content: Buffer.from(text).toString("base64"),
          });
    }
    const raw = url.startsWith(
      `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/`,
    )
      ? atPush[
          url.slice(
            `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/`
              .length,
          )
        ]
      : undefined;
    return raw === undefined
      ? new Response(null, { status: 404 })
      : new Response(raw, { status: 200 });
  });
}

// Answers the mods README at the pushed commit with `atPush`, and on main
// with `onMain`.
function readmes(atPush: string, onMain = atPush) {
  serve({ "mods/README.md": atPush }, { "mods/README.md": onMain });
}

const skillPath = "plugins/workflow/skills/commit/SKILL.md";
const pluginPath = "plugins/workflow/.claude-plugin/plugin.json";

function skillMd(subject: string): string {
  return `---\nname: commit\nmetadata:\n  illustration: ${subject}\n---\n\n# Commit\n`;
}

function pluginManifest(subject: string): string {
  return JSON.stringify({
    name: "workflow",
    metadata: { illustration: subject },
  });
}

// Serves each kind's manifest from `manifests`, keyed by kind.
function manifests(byKind: Record<string, unknown>) {
  get.mockImplementation(async (pathname: string) => {
    const kind = pathname.split("/")[0];
    return kind in byKind ? manifest(byKind[kind]) : null;
  });
}

function published(kind: string, slug: string, subject: string) {
  return {
    [slug]: {
      url: `https://example.public.blob.vercel-storage.com/${kind}/${slug}-0123456789ab.webp`,
      alt: `A ${slug}`,
      prompt: "p",
      model: "m",
      updatedAt: "2026-12-01T00:00:00.000Z",
      subject,
    },
  };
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
    started: [{ kind: "mods", slug: "alpha", runId: "wrun_alpha" }],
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
      [{ kind: "mods", slug: "alpha", path: "mods/README.md", ref: sha }],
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
  assert.deepEqual(body.skipped, ["mods:a", "mods:b", "mods:c", "mods:d"]);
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
  assert.deepEqual(body.skipped, ["mods:a"]);
});

test("a subject that main no longer has is not drawn", async () => {
  readmes(
    readme("alpha", "beta"),
    readme("beta").concat("\n### 🧩 alpha\n\n<!-- illustration: newer -->\n"),
  );
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, [
    { kind: "mods", slug: "beta", runId: "wrun_beta" },
  ]);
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
  assert.deepEqual(body.started, [
    { kind: "mods", slug: "beta", runId: "wrun_beta" },
  ]);
  assert.deepEqual(body.skipped, ["mods:alpha"]);
  assert.match(body.reason, /alpha/);
});

test("a start that fails otherwise answers 502 so Connect retries", async () => {
  start.mockRejectedValue(new Error("queue unavailable"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.deepEqual(body.failed, ["mods:alpha", "mods:beta"]);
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

test("a push that changes a skill's subject starts its draw", async () => {
  serve({ [skillPath]: skillMd("a commit") });
  const response = await POST(
    forwarded("push", push("refs/heads/main", [skillPath])),
  );
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {
    started: [{ kind: "skills", slug: "commit", runId: "wrun_commit" }],
    skipped: [],
  });
  assert.equal(get.mock.calls[0]?.[0], "skills/manifest.json");
  assert.deepEqual(fetch.mock.calls.map(([input]) => String(input)).sort(), [
    `https://api.github.com/repos/tartinerlabs/skills/contents/${skillPath}?ref=main`,
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/${skillPath}`,
  ]);
  assert.deepEqual(start.mock.calls, [
    [
      illustrate,
      [{ kind: "skills", slug: "commit", path: skillPath, ref: sha }],
      {
        hook: { token: "illustrate:skills:commit" },
        region: "sin1",
        attributes: { kind: "skills", slug: "commit", ref: sha },
      },
    ],
  ]);
});

test("a push that changes a plugin's subject starts its draw", async () => {
  serve({ [pluginPath]: pluginManifest("a workflow") });
  const response = await POST(
    forwarded("push", push("refs/heads/main", [pluginPath])),
  );
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {
    started: [{ kind: "plugins", slug: "workflow", runId: "wrun_workflow" }],
    skipped: [],
  });
  assert.equal(get.mock.calls[0]?.[0], "plugins/manifest.json");
  assert.deepEqual(start.mock.calls[0]?.[1], [
    { kind: "plugins", slug: "workflow", path: pluginPath, ref: sha },
  ]);
});

test("a skill or plugin already drawn from its subject is not drawn again", async () => {
  // Neither is read on main, so a file main no longer has does not matter.
  serve(
    {
      [skillPath]: skillMd("a commit"),
      [pluginPath]: pluginManifest("a workflow"),
    },
    {},
  );
  manifests({
    skills: published("skills", "commit", "a commit"),
    plugins: published("plugins", "workflow", "a workflow"),
  });
  const response = await POST(
    forwarded("push", push("refs/heads/main", [skillPath, pluginPath])),
  );
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { started: [], skipped: [] });
  assert.equal(start.mock.calls.length, 0);
  assert.ok(
    fetch.mock.calls.every(
      ([input]) => !String(input).startsWith("https://api.github.com/"),
    ),
  );
});

test("a mod heading that is not a lowercase slug is not started", async () => {
  readmes(readme("alpha", "My_mod"));
  const response = await POST(forwarded("push", touchesReadme()));
  assert.equal(response.status, 202);
  assert.deepEqual((await response.json()).started, [
    { kind: "mods", slug: "alpha", runId: "wrun_alpha" },
  ]);
});

test("a skill or plugin without a subject is not drawn", async () => {
  serve({
    [skillPath]: "---\nname: commit\n---\n",
    [pluginPath]: '{ "name": "workflow" }',
  });
  const response = await POST(
    forwarded("push", push("refs/heads/main", [skillPath, pluginPath])),
  );
  assert.equal(response.status, 202);
  assert.deepEqual((await response.json()).started, []);
});

test("the draw cap is shared across mods, skills and plugins", async () => {
  serve({
    "mods/README.md": readme("alpha", "beta"),
    [skillPath]: skillMd("a commit"),
    [pluginPath]: pluginManifest("a workflow"),
  });
  const response = await POST(
    forwarded(
      "push",
      push("refs/heads/main", ["mods/README.md", skillPath, pluginPath]),
    ),
  );
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, []);
  assert.deepEqual(body.skipped, [
    "mods:alpha",
    "mods:beta",
    "skills:commit",
    "plugins:workflow",
  ]);
  assert.match(body.reason, /4 items .* more than the 3/);
  assert.equal(start.mock.calls.length, 0);
});

test("a held skill does not count against the shared cap", async () => {
  serve({
    "mods/README.md": readme("alpha", "beta"),
    [skillPath]: skillMd("a commit"),
    [pluginPath]: pluginManifest("a workflow"),
  });
  getHookByToken.mockImplementation(async (token: string) => {
    if (token === "illustrate:skills:commit") {
      return { runId: "wrun_earlier" };
    }
    throw new Error("Hook not found");
  });
  const response = await POST(
    forwarded(
      "push",
      push("refs/heads/main", ["mods/README.md", skillPath, pluginPath]),
    ),
  );
  assert.equal(response.status, 202);
  const body = await response.json();
  assert.deepEqual(body.started, [
    { kind: "mods", slug: "alpha", runId: "wrun_alpha" },
    { kind: "mods", slug: "beta", runId: "wrun_beta" },
    { kind: "plugins", slug: "workflow", runId: "wrun_workflow" },
  ]);
  assert.deepEqual(body.skipped, ["skills:commit"]);
  assert.match(body.reason, /skills:commit/);
});

test("a skill whose subject on main differs is not drawn", async () => {
  serve(
    {
      [skillPath]: skillMd("a commit"),
      [pluginPath]: pluginManifest("a workflow"),
    },
    {
      [skillPath]: skillMd("a newer commit"),
      [pluginPath]: pluginManifest("a workflow"),
    },
  );
  const response = await POST(
    forwarded("push", push("refs/heads/main", [skillPath, pluginPath])),
  );
  assert.equal(response.status, 202);
  assert.deepEqual((await response.json()).started, [
    { kind: "plugins", slug: "workflow", runId: "wrun_workflow" },
  ]);
});

test("a skill that cannot be read at the pushed commit answers 502", async () => {
  serve({
    "mods/README.md": readme("alpha"),
    [skillPath]: skillMd("a commit"),
  });
  const served = fetch.getMockImplementation();
  fetch.mockImplementation(async (input: string | URL) =>
    String(input).startsWith("https://raw.githubusercontent.com/") &&
    String(input).endsWith("SKILL.md")
      ? new Response(null, { status: 500 })
      : served?.(input),
  );
  const response = await POST(
    forwarded("push", push("refs/heads/main", ["mods/README.md", skillPath])),
  );
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /500/);
  assert.equal(start.mock.calls.length, 0);
});

test("a plugin main does not answer for answers 502", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  serve({ [pluginPath]: pluginManifest("a workflow") }, {});
  const response = await POST(
    forwarded("push", push("refs/heads/main", [pluginPath])),
  );
  assert.equal(response.status, 502);
  assert.equal(start.mock.calls.length, 0);
});

test("a skills manifest that cannot be read answers 502", async () => {
  serve({ [skillPath]: skillMd("a commit") });
  get.mockRejectedValue(new Error("BlobServiceNotAvailable"));
  const response = await POST(
    forwarded("push", push("refs/heads/main", [skillPath])),
  );
  assert.equal(response.status, 502);
  assert.equal(start.mock.calls.length, 0);
});

test("a push to main touching only Xcode Skills draws nothing", async () => {
  const response = await POST(
    forwarded(
      "push",
      push("refs/heads/main", ["plugins/xcode-skills/skills/foo/SKILL.md"]),
    ),
  );
  assert.equal(response.status, 204);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});

test("a push to another branch draws nothing", async () => {
  const response = await POST(
    forwarded(
      "push",
      push("refs/heads/feature", ["mods/README.md", skillPath]),
    ),
  );
  assert.equal(response.status, 204);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(start.mock.calls.length, 0);
});

test("a push to main that leaves every subject file alone draws nothing", async () => {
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
