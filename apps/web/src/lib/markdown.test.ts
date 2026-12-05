import assert from "node:assert/strict";
import { test } from "vitest";
import { llmsTxt, skillMarkdown } from "./markdown";
import { getSkills } from "./skills";

const siteUrl = new URL("https://skills.example.com");

test("llms.txt links every skill's Markdown page once", () => {
  const skills = getSkills();
  const text = llmsTxt(skills, siteUrl);
  assert.ok(text.startsWith("# Tartiner Labs skills\n\n> "));
  for (const skill of skills) {
    const link = `(https://skills.example.com/skills/${skill.name}.md)`;
    assert.equal(text.split(link).length - 1, 1, skill.name);
  }
});

test("a skill's Markdown says what it does and how to install it", () => {
  const commit = getSkills().find((skill) => skill.name === "commit");
  assert.ok(commit);
  const text = skillMarkdown(commit, siteUrl);
  assert.ok(text.startsWith(`# ${commit.title} (/workflow:commit)\n`));
  assert.ok(text.includes(`> ${commit.about}`));
  assert.ok(text.includes("### Claude Code"));
  assert.ok(text.includes("claude plugin install workflow@tartinerlabs"));
  assert.match(
    text,
    /^- Page: https:\/\/skills\.example\.com\/skills\/commit$/m,
  );
  for (const rule of commit.rules) {
    assert.ok(text.includes(`**${rule.title}**`), rule.name);
  }
  assert.ok(text.includes("### When should I use it?\n\nUse it when "));
  assert.ok(!/\n{3,}/.test(text));
});
