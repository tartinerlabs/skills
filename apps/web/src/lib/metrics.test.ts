import assert from "node:assert/strict";
import { test } from "vitest";
import {
  toCopyCounts,
  toInstallCounts,
  toRelease,
  toWeeklyCopies,
} from "./metrics";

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

test("fills the weeks with no copies between the first and the last", () => {
  const body = {
    results: [
      ["2026-11-01", 4],
      ["2026-11-22", 9],
      ["2026-11-08T00:00:00Z", 2],
      ["not a date", 5],
      ["2026-11-15", "3"],
      "nope",
    ],
  };
  assert.deepEqual(toWeeklyCopies(body), [
    { week: "2026-11-01", copies: 4 },
    { week: "2026-11-08", copies: 2 },
    { week: "2026-11-15", copies: 0 },
    { week: "2026-11-22", copies: 9 },
  ]);
});

test("gives no weekly copies for an unexpected reply", () => {
  assert.deepEqual(toWeeklyCopies(null), []);
  assert.deepEqual(toWeeklyCopies({ detail: "Invalid token" }), []);
  assert.deepEqual(toWeeklyCopies({ results: [] }), []);
});
