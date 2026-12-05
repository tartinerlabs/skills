import assert from "node:assert/strict";
import test from "node:test";
import { toInstallCounts, toRelease } from "./metrics.ts";

test("keeps install counts for shipped skills only", () => {
  const body = {
    data: [
      { slug: "commit", installs: 458 },
      { slug: "removed-skill", installs: 900 },
      { slug: "deps", installs: "12" },
      { slug: "testing", installs: 30 },
      null,
    ],
    pagination: { page: 0, hasMore: false },
  };
  assert.deepEqual(toInstallCounts(body), { commit: 458, testing: 30 });
});

test("gives no install counts for an unexpected reply", () => {
  assert.deepEqual(toInstallCounts(null), {});
  assert.deepEqual(
    toInstallCounts({ error: "authentication_required", message: "" }),
    {},
  );
  assert.deepEqual(toInstallCounts({ data: "nope" }), {});
});

test("picks the latest skills release, not a mods one", () => {
  const releases = [
    { tag_name: "v3.0.0-rc.1", draft: false, prerelease: true },
    { tag_name: "mods-v0.25.0", draft: false, prerelease: false },
    { tag_name: "v2.20.1", draft: false, prerelease: false },
    { tag_name: "v2.20.0", draft: false, prerelease: false },
  ];
  assert.equal(toRelease(releases), "v2.20.1");
  assert.equal(toRelease([]), null);
  assert.equal(toRelease({ message: "API rate limit exceeded" }), null);
});
