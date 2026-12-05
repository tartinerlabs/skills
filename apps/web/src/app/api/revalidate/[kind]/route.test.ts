import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";

const { revalidateTag, verifyVercelOidc } = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  verifyVercelOidc: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag }));
vi.mock("eve/channels/auth", () => ({
  extractBearerToken: (header: string | null) =>
    header?.replace(/^Bearer /, "") ?? null,
  verifyVercelOidc,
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
  verifyVercelOidc.mockReset();
});

test("a verified call clears its own kind's images", async () => {
  verifyVercelOidc.mockResolvedValue({ ok: true });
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
  assert.equal(verifyVercelOidc.mock.calls.length, 0);
  assert.equal(revalidateTag.mock.calls.length, 0);
});

test("a call the verifier rejects is refused", async () => {
  verifyVercelOidc.mockResolvedValue({ ok: false });
  const response = await call("skills");
  assert.equal(response.status, 401);
  assert.equal(revalidateTag.mock.calls.length, 0);
});
