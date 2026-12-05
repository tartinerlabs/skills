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

function call(kind: string) {
  return POST(
    new Request(`http://localhost/api/revalidate/${kind}`, {
      method: "POST",
      headers: { authorization: "Bearer token" },
    }),
    { params: Promise.resolve({ kind }) },
  );
}

beforeEach(() => {
  revalidateTag.mockClear();
  verify.mockReset();
});

test("a verified call clears its own kind's images", async () => {
  verify.mockResolvedValue(true);
  for (const [kind, tag] of [
    ["mods", "mod:images"],
    ["skills", "skill:images"],
    ["plugins", "plugin:images"],
  ]) {
    revalidateTag.mockClear();
    const response = await call(kind as string);
    assert.equal(response.status, 204);
    assert.deepEqual(revalidateTag.mock.calls, [[tag, "max"]]);
  }
});

test("an unknown kind is not found, before any check", async () => {
  const response = await call("themes");
  assert.equal(response.status, 404);
  assert.equal(verify.mock.calls.length, 0);
  assert.equal(revalidateTag.mock.calls.length, 0);
});

test("a call the verifier rejects is refused", async () => {
  verify.mockRejectedValue(new Error("Exchanged OIDC tokens are not accepted"));
  const response = await call("skills");
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
});

test("a falsy verifier result is refused", async () => {
  verify.mockResolvedValue(false);
  const response = await call("mods");
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
});
