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
const { generateImage, getToken, fetch } = vi.hoisted(() => ({
  generateImage: vi.fn(),
  getToken: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("@vercel/blob", () => blob);
vi.mock("ai", () => ({ generateImage }));
vi.mock("@vercel/connect", () => ({ getToken }));
vi.mock("@vercel/oidc", () => ({ getVercelOidcToken: async () => "oidc" }));
vi.stubGlobal("fetch", fetch);

const { drawDraft, refreshSite, writeManifest } = await import("./steps");

const sha = "0123456789abcdef0123456789abcdef01234567";
const store = "https://example.public.blob.vercel-storage.com";
const prompt = illustrationPrompt("a lighthouse");
const pathname = illustrationPathname("alpha", illustrationHash(prompt));
const readme = "### 🧩 alpha\n\n<!-- illustration: a lighthouse -->\n";

const publish = {
  slug: "alpha",
  url: `${store}/${pathname}`,
  alt: "A lighthouse",
  prompt,
  subject: "a lighthouse",
  ref: sha,
};

// Answers the README at a commit with `readme`, and on main, through the
// GitHub contents API, with `main`.
function readmes(main = readme) {
  fetch.mockImplementation(async (input: string | URL) => {
    if (String(input).startsWith("https://api.github.com/")) {
      return Response.json({
        encoding: "base64",
        content: Buffer.from(main).toString("base64"),
      });
    }
    return new Response(readme);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  readmes();
  getToken.mockResolvedValue("installation-token");
  blob.get.mockResolvedValue({
    statusCode: 200,
    stream: new Response("{}").body,
    blob: { etag: 'W/"abc"' },
  });
  blob.put.mockResolvedValue({ url: publish.url });
});

test("drawDraft reuses an upload that already exists", async () => {
  blob.head.mockResolvedValue({ url: publish.url });
  const draft = await drawDraft("alpha", sha);
  assert.deepEqual(draft, {
    slug: "alpha",
    url: publish.url,
    prompt,
    hash: illustrationHash(prompt),
    subject: "a lighthouse",
  });
  assert.equal(generateImage.mock.calls.length, 0);
});

test("drawDraft draws and uploads a missing draft once", async () => {
  blob.head.mockRejectedValue(new blob.BlobNotFoundError());
  generateImage.mockResolvedValue({
    image: { mediaType: "image/webp", uint8Array: new Uint8Array([1]) },
  });
  const draft = await drawDraft("alpha", sha);
  assert.equal(draft.url, publish.url);
  assert.equal(generateImage.mock.calls.length, 1);
  assert.equal(generateImage.mock.calls[0]?.[0].maxRetries, 0);
  assert.equal(blob.put.mock.calls[0]?.[0], pathname);
});

test("drawDraft fails for good on a refusal or an image that is not WebP", async () => {
  blob.head.mockRejectedValue(new blob.BlobNotFoundError());
  generateImage.mockRejectedValue(
    Object.assign(new Error("content policy"), { isRetryable: false }),
  );
  await assert.rejects(drawDraft("alpha", sha), FatalError);

  generateImage.mockResolvedValue({
    image: { mediaType: "image/png", uint8Array: new Uint8Array([1]) },
  });
  await assert.rejects(drawDraft("alpha", sha), FatalError);
  assert.equal(blob.put.mock.calls.length, 0);
});

test("drawDraft retries once at most", () => {
  assert.equal(drawDraft.maxRetries, 1);
});

test("writeManifest writes the entry against the store's etag", async () => {
  assert.equal(await writeManifest(publish), true);
  const [name, body, options] = blob.put.mock.calls[0] ?? [];
  assert.equal(name, "mods/manifest.json");
  assert.equal(JSON.parse(body).alpha.subject, "a lighthouse");
  assert.equal(options.ifMatch, '"abc"');
});

test("writeManifest answers false when the manifest changed meanwhile", async () => {
  blob.put.mockRejectedValue(new blob.BlobPreconditionFailedError());
  assert.equal(await writeManifest(publish), false);
});

test("writeManifest refuses a draft from elsewhere or another prompt", async () => {
  await assert.rejects(
    writeManifest({ ...publish, url: `https://example.com/${pathname}` }),
    FatalError,
  );
  await assert.rejects(
    writeManifest({ ...publish, prompt: illustrationPrompt("a boat") }),
    FatalError,
  );
  assert.equal(blob.put.mock.calls.length, 0);
});

test("writeManifest refuses a subject main no longer has", async () => {
  readmes("### 🧩 alpha\n\n<!-- illustration: a boat -->\n");
  await assert.rejects(writeManifest(publish), FatalError);
  assert.equal(blob.put.mock.calls.length, 0);
});

test("refreshSite is needed off Vercel and retries a minute apart", async () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  assert.equal(await refreshSite(), "needed");

  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "skills.example.com");
  fetch.mockResolvedValue(new Response(null, { status: 503 }));
  await assert.rejects(refreshSite(), RetryableError);

  fetch.mockResolvedValue(new Response(null, { status: 204 }));
  assert.equal(await refreshSite(), "started");
  assert.equal(
    String(fetch.mock.calls.at(-1)?.[0]),
    "https://skills.example.com/api/revalidate/mods",
  );
});
