import assert from "node:assert/strict";
import { test } from "vitest";
import {
  findLanding,
  landingInstall,
  landingIntro,
  landingQuestions,
  landingSkills,
  landings,
} from "./landing";
import { getSkills } from "./skills";

test("there is a guide page for every audience and goal, each with skills", () => {
  const skills = getSkills();
  assert.equal(landings.length, 10);
  assert.equal(new Set(landings.map((landing) => landing.path)).size, 10);
  for (const landing of landings) {
    const listed = landingSkills(landing, skills);
    assert.ok(listed.length > 0, landing.path);
    assert.ok(landingIntro(landing, listed.length).endsWith("."));
    for (const { answer } of landingQuestions(landing, listed)) {
      assert.equal(answer.split("`").length % 2, 1, landing.path);
      assert.ok(!answer.includes("undefined"), landing.path);
    }
  }
});

test("a guide page lists its skills and how to install them", () => {
  const skills = getSkills();
  const designers = findLanding("audience", "designers");
  assert.ok(designers);
  const listed = landingSkills(designers, skills);
  assert.deepEqual(
    listed.map((skill) => skill.name),
    ["ux-psychology", "accessibility", "visual-design", "logo-design"],
  );
  assert.ok(
    landingIntro(designers, 4).startsWith("Four free skills that teach"),
  );
  assert.deepEqual(landingInstall(listed), [
    "claude plugin marketplace add tartinerlabs/skills",
    "claude plugin install design@tartinerlabs",
  ]);
  const [first] = landingQuestions(designers, listed);
  assert.equal(first?.question, "Do I need to write code?");

  // Every goal's skills add up to the whole catalogue.
  const byGoal = landings
    .filter((landing) => landing.kind === "goal")
    .flatMap((landing) => landingSkills(landing, skills));
  assert.equal(byGoal.length, skills.length);
  assert.equal(findLanding("goal", "designers"), undefined);
});
