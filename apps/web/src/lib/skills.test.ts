import assert from "node:assert/strict";
import { test } from "node:test";
import { collections } from "@repo/validate-skills/catalog";
import { getSkills } from "./skills.ts";

test("loads exactly the 20 skills in the collections table", () => {
  const skills = getSkills();
  assert.equal(skills.length, 20);
  assert.deepEqual(
    skills.map((skill) => skill.command),
    collections.flatMap((collection) =>
      collection.skills.map((name) => `/${collection.name}:${name}`),
    ),
  );
});

test("reads site metadata, rules and the release version", () => {
  const security = getSkills().find((skill) => skill.name === "security");
  assert.ok(security);
  assert.equal(security.command, "/security:security");
  assert.equal(security.goal, "ship-code-safely");
  assert.ok(security.audience.length > 0);
  assert.equal(security.ruleCount, security.rules.length);
  assert.ok(security.rules.every((rule) => rule.title !== ""));
  assert.match(security.version, /^\d+\.\d+\.\d+$/);
  assert.equal(security.source, "tartinerlabs/skills");
  assert.equal(security.author, "Tartiner Labs");
});
