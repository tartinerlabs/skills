import assert from "node:assert/strict";
import { test } from "vitest";
import { llmsTxt, notFoundMarkdown, skillMarkdown } from "./markdown";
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

test("llms.txt says when to use the skills, before the link lists", () => {
  const text = llmsTxt(getSkills(), siteUrl);
  const guidance = text.indexOf("When to use these skills:");
  assert.ok(guidance > 0);
  // llmstxt.org: free text comes before the first H2; H2s hold link lists.
  assert.ok(guidance < text.indexOf("\n## "));
  assert.ok(text.includes("How an agent should use them:"));
  assert.ok(text.includes("Accept: text/markdown"));
  for (const path of ["/about", "/contact", "/privacy"]) {
    assert.ok(text.includes(`(https://skills.example.com${path})`), path);
  }
  assert.ok(text.includes("(https://github.com/tartinerlabs)"));
});

test("llms.txt links the JSON API and its OpenAPI description", () => {
  const text = llmsTxt(getSkills(), siteUrl);
  assert.ok(text.includes("\n## API\n"));
  for (const path of [
    "/openapi.json",
    "/api/skills",
    "/.well-known/api-catalog",
  ]) {
    assert.ok(text.includes(`(https://skills.example.com${path})`), path);
  }
});

test("the Markdown 404 explains the error and links the index", () => {
  const text = notFoundMarkdown(siteUrl);
  assert.ok(text.startsWith("# Page not found\n"));
  assert.ok(text.includes("There is no page at this address."));
  assert.ok(text.includes("(https://skills.example.com/llms.txt)"));
  assert.ok(text.includes("(https://skills.example.com/sitemap.xml)"));
});
