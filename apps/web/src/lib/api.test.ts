import assert from "node:assert/strict";
import { test } from "vitest";
import { isSkillName, problem, skillDetail, skillSummary } from "./api";
import { getSkills } from "./skills";

const siteUrl = new URL("https://skills.example.com");

test("a skill summary links the page, its Markdown and its JSON", () => {
  const commit = getSkills().find((skill) => skill.name === "commit");
  assert.ok(commit);
  const summary = skillSummary(commit, siteUrl);
  assert.equal(summary.command, "/workflow:commit");
  assert.equal(summary.url, "https://skills.example.com/skills/commit");
  assert.equal(
    summary.markdownUrl,
    "https://skills.example.com/skills/commit.md",
  );
  assert.equal(summary.apiUrl, "https://skills.example.com/api/skills/commit");
  const detail = skillDetail(commit, siteUrl);
  assert.deepEqual(detail.rules, commit.rules);
  assert.equal(
    detail.sourceUrl,
    "https://github.com/tartinerlabs/skills/tree/main/plugins/workflow/skills/commit",
  );
});

test("only catalog skills are skill names", () => {
  assert.ok(isSkillName("commit"));
  assert.ok(!isSkillName("nope"));
  assert.ok(!isSkillName("../commit"));
});

test("a problem is RFC 9457 JSON with a code and a resolution", async () => {
  const response = problem(
    "skill_not_found",
    'There is no skill named "nope".',
    siteUrl,
    "/api/skills/nope",
  );
  assert.equal(response.status, 404);
  assert.equal(
    response.headers.get("Content-Type"),
    "application/problem+json; charset=utf-8",
  );
  const body = await response.json();
  assert.equal(body.status, 404);
  assert.equal(body.title, "Skill not found");
  assert.equal(body.code, "skill_not_found");
  assert.equal(body.instance, "/api/skills/nope");
  assert.ok(body.resolution.includes("/api/skills"));
  assert.equal(
    body.type,
    "https://skills.example.com/openapi.json#problem-skill_not_found",
  );
});
