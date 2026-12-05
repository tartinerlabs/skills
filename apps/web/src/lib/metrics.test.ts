import assert from "node:assert/strict";
import { test } from "vitest";
import { toCopyCounts, toInstallCounts, toRelease } from "./metrics";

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

test("keeps copy counts for shipped skills and known agents", () => {
  const body = {
    columns: ["properties.skill", "properties.channel", "count()"],
    results: [
      ["commit", "codex", 12],
      ["commit", "claude-code", 40],
      ["commit", "some-other-agent", 9],
      ["removed-skill", "codex", 5],
      ["testing", "cursor", "3"],
      [null, "codex", 2],
      "nope",
    ],
  };
  assert.deepEqual(toCopyCounts(body), {
    commit: { codex: 12, "claude-code": 40 },
  });
});

test("gives no copy counts for an unexpected reply", () => {
  assert.deepEqual(toCopyCounts(null), {});
  assert.deepEqual(toCopyCounts({ detail: "Invalid token" }), {});
  assert.deepEqual(toCopyCounts({ results: "nope" }), {});
});
