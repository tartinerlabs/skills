import assert from "node:assert/strict";
import { test } from "vitest";
import { skillQuestions } from "./questions";
import { getSkills } from "./skills";

test("every skill answers when, who, how to install and the price", () => {
  for (const skill of getSkills()) {
    const questions = skillQuestions(skill);
    assert.deepEqual(
      questions.map(({ question }) => question),
      [
        "When should I use it?",
        "Who is it for?",
        "How do I install it?",
        "Is it free?",
      ],
      skill.name,
    );
    for (const { answer } of questions) {
      // Backticks pair up, and no answer is cut off or left unfilled.
      assert.equal(answer.split("`").length % 2, 1, skill.name);
      assert.ok(/[.)\w]$/.test(answer) && !answer.includes("undefined"));
    }
  }
});

test("answers name the audience, the commands and the licence", () => {
  const commit = getSkills().find((skill) => skill.name === "commit");
  assert.ok(commit);
  const [when, who, install, free] = skillQuestions(commit);
  assert.ok(when?.answer.startsWith("Use it when committing changes"));
  assert.ok(who?.answer.startsWith("Developers who want to ship code safely."));
  assert.ok(
    install?.answer.includes("`claude plugin install workflow@tartinerlabs`"),
  );
  assert.ok(
    install?.answer.includes(
      "`pnpm dlx skills add tartinerlabs/skills/commit -a claude-code`",
    ),
  );
  assert.ok(free?.answer.includes("MIT licence"));
});
