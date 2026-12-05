import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";

const { revalidateTag, verify } = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  verify: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag }));
vi.mock("@vercel/connect/chat", () => ({
  createConnectWebhookVerifier: () => verify,
}));

const { POST } = await import("./route");

function forwarded(): Request {
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers: { authorization: "Bearer token" },
    body: JSON.stringify({ action: "published" }),
  });
}

beforeEach(() => {
  revalidateTag.mockClear();
  verify.mockReset();
});

test("a verified forwarded release clears the GitHub stats", async () => {
  verify.mockResolvedValue(true);
  const response = await POST(forwarded());
  assert.equal(response.status, 204);
  assert.deepEqual(revalidateTag.mock.calls, [["github", "max"]]);
  assert.equal(verify.mock.calls[0]?.[1], '{"action":"published"}');
});

test("a request the verifier rejects is refused", async () => {
  verify.mockRejectedValue(new Error("Missing Authorization bearer token"));
  const response = await POST(forwarded());
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
});
