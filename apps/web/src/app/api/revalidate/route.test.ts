import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, test, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag }));

const { POST } = await import("./route");

const secret = "test-secret";
const body = JSON.stringify({ action: "published" });

function webhook(event: string, signature: string | null): Request {
  const headers: Record<string, string> = { "x-github-event": event };
  if (signature !== null) {
    headers["x-hub-signature-256"] = signature;
  }
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
    body,
  });
}

function sign(text: string, key = secret): string {
  return `sha256=${createHmac("sha256", key).update(text).digest("hex")}`;
}

beforeEach(() => {
  vi.stubEnv("GITHUB_WEBHOOK_SECRET", secret);
  revalidateTag.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test("a signed release clears the GitHub stats", async () => {
  const response = await POST(webhook("release", sign(body)));
  assert.equal(response.status, 204);
  assert.deepEqual(revalidateTag.mock.calls, [["github", "max"]]);
});

test("a signed ping is accepted without clearing anything", async () => {
  const response = await POST(webhook("ping", sign(body)));
  assert.equal(response.status, 204);
  assert.equal(revalidateTag.mock.calls.length, 0);
});

test("a missing or wrong signature is refused", async () => {
  for (const signature of [null, sign(body, "other"), "sha256=short"]) {
    const response = await POST(webhook("release", signature));
    assert.equal(response.status, 401);
  }
  assert.equal(revalidateTag.mock.calls.length, 0);
});

test("without a secret every request is refused", async () => {
  vi.stubEnv("GITHUB_WEBHOOK_SECRET", "");
  const response = await POST(webhook("release", sign(body)));
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
});
