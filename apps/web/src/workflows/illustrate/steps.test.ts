import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";
import { FatalError, RetryableError } from "workflow";
import {
  illustrationHash,
  illustrationPathname,
  illustrationPrompt,
} from "../../lib/mod-images";

// Without the workflow compiler "use step" does nothing, so the steps run here
// as plain functions (node_modules/workflow/docs/testing/index.mdx).

const blob = vi.hoisted(() => {
  class BlobNotFoundError extends Error {}
  class BlobPreconditionFailedError extends Error {}
  return {
    head: vi.fn(),
    put: vi.fn(),
    get: vi.fn(),
    BlobNotFoundError,
    BlobPreconditionFailedError,
  };
});
const { generateImage, generateText, getToken, fetch } = vi.hoisted(() => ({
  generateImage: vi.fn(),
  generateText: vi.fn(),
  getToken: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("@vercel/blob", () => blob);
vi.mock("ai", () => ({
  generateImage,
  generateText,
  Output: { object: (options: unknown) => options },
}));
vi.mock("@vercel/connect", () => ({ getToken }));
vi.mock("@vercel/oidc", () => ({ getVercelOidcToken: async () => "oidc" }));
vi.stubGlobal("fetch", fetch);

const { drawDraft, manifestIsLive, refreshSite, reviewDraft, writeManifest } =
  await import("./steps");

const sha = "0123456789abcdef0123456789abcdef01234567";
const store = "https://example.public.blob.vercel-storage.com";
const prompt = illustrationPrompt("a lighthouse");
const hash = illustrationHash(prompt);

// One item of each kind, with its subject file at the pushed commit and the
// same file with another subject.
const cases = [
  {
    item: { kind: "mods", slug: "alpha", path: "mods/README.md" },
    text: "### 🧩 alpha\n\n<!-- illustration: a lighthouse -->\n",
    changed: "### 🧩 alpha\n\n<!-- illustration: a boat -->\n",
  },
  {
    item: {
      kind: "skills",
      slug: "alpha",
      path: "plugins/workflow/skills/alpha/SKILL.md",
    },
    text: "---\nname: alpha\nmetadata:\n  illustration: a lighthouse\n---\n",
    changed: "---\nname: alpha\nmetadata:\n  illustration: a boat\n---\n",
  },
  {
    item: {
      kind: "plugins",
      slug: "alpha",
      path: "plugins/alpha/.claude-plugin/plugin.json",
    },
    text: '{ "metadata": { "illustration": "a lighthouse" } }',
    changed: '{ "metadata": { "illustration": "a boat" } }',
  },
] as const;

const [mods] = cases;

function publishFor(item: (typeof cases)[number]["item"]) {
  return {
    ...item,
    url: `${store}/${illustrationPathname(item.slug, hash, item.kind)}`,
    alt: "A lighthouse",
    prompt,
    subject: "a lighthouse",
    ref: sha,
  };
}

// Answers the subject file at a commit with `text`, and on main, through the
// GitHub contents API, with `main`.
function files(text: string, main = text) {
  fetch.mockImplementation(async (input: string | URL) => {
    if (String(input).startsWith("https://api.github.com/")) {
      return Response.json({
        encoding: "base64",
        content: Buffer.from(main).toString("base64"),
      });
    }
    return new Response(text);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  files(mods.text);
  getToken.mockResolvedValue("installation-token");
  blob.get.mockResolvedValue({
    statusCode: 200,
    stream: new Response("{}").body,
    blob: { etag: 'W/"abc"' },
  });
  blob.put.mockImplementation(async (name: string) => ({
    url: `${store}/${name}`,
  }));
});

for (const { item, text } of cases) {
  test(`drawDraft reuses an upload that already exists (${item.kind})`, async () => {
    files(text);
    const { url } = publishFor(item);
    blob.head.mockResolvedValue({ url });
    const draft = await drawDraft(item, sha);
    assert.deepEqual(draft, {
      ...item,
      url,
      prompt,
      hash,
      subject: "a lighthouse",
    });
    assert.equal(
      String(fetch.mock.calls[0]?.[0]),
      `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/${item.path}`,
    );
    assert.equal(generateImage.mock.calls.length, 0);
  });

  test(`drawDraft draws and uploads a missing draft once (${item.kind})`, async () => {
    files(text);
    blob.head.mockRejectedValue(new blob.BlobNotFoundError());
    generateImage.mockResolvedValue({
      image: { mediaType: "image/webp", uint8Array: new Uint8Array([1]) },
    });
    const draft = await drawDraft(item, sha);
    assert.equal(draft.url, publishFor(item).url);
    assert.equal(generateImage.mock.calls.length, 1);
    assert.equal(generateImage.mock.calls[0]?.[0].maxRetries, 0);
    assert.equal(
      blob.put.mock.calls[0]?.[0],
      `${item.kind}/alpha-${hash}.webp`,
    );
  });

  test(`writeManifest writes the entry against the store's etag (${item.kind})`, async () => {
    files(text);
    assert.equal(await writeManifest(publishFor(item)), true);
    const [name, body, options] = blob.put.mock.calls[0] ?? [];
    assert.equal(name, `${item.kind}/manifest.json`);
    assert.equal(JSON.parse(body).alpha.subject, "a lighthouse");
    assert.equal(options.ifMatch, '"abc"');
    assert.equal(
      String(fetch.mock.calls[0]?.[0]),
      `https://api.github.com/repos/tartinerlabs/skills/contents/${item.path}?ref=main`,
    );
  });
}

for (const { item, text, changed } of cases) {
  test(`writeManifest refuses a subject main no longer has (${item.kind})`, async () => {
    files(text, changed);
    await assert.rejects(writeManifest(publishFor(item)), FatalError);
    assert.equal(blob.put.mock.calls.length, 0);
  });
}

const kindName = { mods: "mod", skills: "skill", plugins: "plugin" };

for (const { item } of cases) {
  test(`manifestIsLive reads the ${item.kind} manifest (${item.kind})`, async () => {
    const publish = publishFor(item);
    const entry = { ...publish, model: "m", updatedAt: "2026-12-01" };
    fetch.mockResolvedValue(Response.json({ alpha: entry }));
    assert.equal(await manifestIsLive(publish), true);
    assert.equal(
      String(fetch.mock.calls.at(-1)?.[0]),
      `${store}/${item.kind}/manifest.json`,
    );
    fetch.mockResolvedValue(Response.json({ alpha: { ...entry, alt: "Old" } }));
    assert.equal(await manifestIsLive(publish), false);
  });

  test(`reviewDraft names the ${kindName[item.kind]} (${item.kind})`, async () => {
    fetch.mockResolvedValue(new Response(new Uint8Array([1])));
    const verdict = { passes: true, failed: [], correction: "", alt: "A" };
    generateText.mockResolvedValue({ output: verdict });
    const { url, prompt } = publishFor(item);
    assert.deepEqual(
      await reviewDraft({
        ...item,
        url,
        prompt,
        hash,
        subject: "a lighthouse",
      }),
      verdict,
    );
    const [message] = generateText.mock.calls.at(-1)?.[0].messages ?? [];
    assert.match(
      message.content[0].text,
      new RegExp(`for the ${kindName[item.kind]} "alpha"`),
    );
  });
}

test("drawDraft fails for good with no subject or a path that does not hold the item", async () => {
  files("### 🧩 alpha\n");
  await assert.rejects(drawDraft(mods.item, sha), FatalError);
  await assert.rejects(
    drawDraft(
      { ...cases[1].item, path: "plugins/alpha/.claude-plugin/plugin.json" },
      sha,
    ),
    FatalError,
  );
  assert.equal(blob.head.mock.calls.length, 0);
});

test("drawDraft fails for good on a refusal or an image that is not WebP", async () => {
  blob.head.mockRejectedValue(new blob.BlobNotFoundError());
  generateImage.mockRejectedValue(
    Object.assign(new Error("content policy"), { isRetryable: false }),
  );
  await assert.rejects(drawDraft(mods.item, sha), FatalError);

  generateImage.mockResolvedValue({
    image: { mediaType: "image/png", uint8Array: new Uint8Array([1]) },
  });
  await assert.rejects(drawDraft(mods.item, sha), FatalError);
  assert.equal(blob.put.mock.calls.length, 0);
});

test("drawDraft retries once at most", () => {
  assert.equal(drawDraft.maxRetries, 1);
});

test("writeManifest answers false when the manifest changed meanwhile", async () => {
  blob.put.mockRejectedValue(new blob.BlobPreconditionFailedError());
  assert.equal(await writeManifest(publishFor(mods.item)), false);
});

test("writeManifest only creates a manifest that does not exist yet", async () => {
  blob.get.mockResolvedValue(null);
  assert.equal(await writeManifest(publishFor(mods.item)), true);
  const options = blob.put.mock.calls[0]?.[2];
  assert.equal(options.allowOverwrite, false);
  assert.equal(options.ifMatch, undefined);
});

test("writeManifest answers false when another run created the manifest first", async () => {
  blob.get.mockResolvedValue(null);
  blob.put.mockRejectedValue(new Error("This blob already exists"));
  blob.head.mockResolvedValue({ url: `${store}/mods/manifest.json` });
  assert.equal(await writeManifest(publishFor(mods.item)), false);
});

test("writeManifest fails on a create that went wrong for another reason", async () => {
  blob.get.mockResolvedValue(null);
  blob.put.mockRejectedValue(new Error("store unavailable"));
  blob.head.mockRejectedValue(new blob.BlobNotFoundError());
  await assert.rejects(writeManifest(publishFor(mods.item)), /unavailable/);
});

test("writeManifest refuses a draft from elsewhere, another prompt, kind or file", async () => {
  const publish = publishFor(mods.item);
  await assert.rejects(
    writeManifest({
      ...publish,
      url: `https://example.com${new URL(publish.url).pathname}`,
    }),
    FatalError,
  );
  await assert.rejects(
    writeManifest({ ...publish, prompt: illustrationPrompt("a boat") }),
    FatalError,
  );
  await assert.rejects(
    writeManifest({ ...publish, kind: "skills" }),
    FatalError,
  );
  await assert.rejects(
    writeManifest({
      ...publish,
      path: "plugins/alpha/.claude-plugin/plugin.json",
    }),
    FatalError,
  );
  assert.equal(blob.put.mock.calls.length, 0);
});

test("refreshSite is needed off Vercel and retries a minute apart", async () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  assert.equal(await refreshSite("mods"), "needed");

  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "skills.example.com");
  fetch.mockResolvedValue(new Response(null, { status: 503 }));
  await assert.rejects(refreshSite("mods"), RetryableError);
});

for (const kind of ["mods", "skills", "plugins"] as const) {
  test(`refreshSite revalidates the ${kind}`, async () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "skills.example.com");
    fetch.mockResolvedValue(new Response(null, { status: 204 }));
    assert.equal(await refreshSite(kind), "started");
    assert.equal(
      String(fetch.mock.calls.at(-1)?.[0]),
      `https://skills.example.com/api/revalidate/${kind}`,
    );
  });
}
