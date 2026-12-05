import assert from "node:assert/strict";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import {
  llmsTxt,
  modMarkdown,
  modsMarkdown,
  notFoundMarkdown,
  pluginMarkdown,
  pluginsMarkdown,
  skillMarkdown,
} from "./markdown";
import { getMods } from "./mods";
import { getPlugins } from "./plugins";
import { getSkills } from "./skills";

const siteUrl = new URL("https://skills.example.com");

test("llms.txt links every skill's Markdown page once", () => {
  const skills = getSkills();
  const text = llmsTxt(skills, getPlugins(skills), getMods(), siteUrl);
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
  assert.ok(text.includes("(https://skills.example.com/plugins/workflow.md)"));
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

// howToUse names /plugins/workflow.md as a bare address, not as (url), so
// it does not count here.
test("llms.txt links every plugin's Markdown page once", () => {
  const skills = getSkills();
  const text = llmsTxt(skills, getPlugins(skills), getMods(), siteUrl);
  for (const { name } of collections) {
    const link = `(https://skills.example.com/plugins/${name}.md)`;
    assert.equal(text.split(link).length - 1, 1, name);
  }
  assert.ok(!text.includes("xcode-skills"));
});

test("a plugin's Markdown lists its skills and installs the whole plugin", () => {
  const workflow = getPlugins(getSkills()).find(
    (plugin) => plugin.name === "workflow",
  );
  assert.ok(workflow);
  const text = pluginMarkdown(workflow, siteUrl);
  assert.ok(text.startsWith("# Workflow plugin\n"));
  assert.ok(text.includes(`> ${workflow.about}`));
  for (const skill of workflow.skills) {
    assert.ok(
      text.includes(`(https://skills.example.com/skills/${skill.name}.md)`),
      skill.name,
    );
  }
  assert.ok(text.includes("claude plugin install workflow@tartinerlabs"));
  assert.ok(text.includes("### skills.sh"));
  assert.ok(text.includes("installs one skill at a time"));
  for (const wrong of [
    "pnpm dlx skills add",
    "Run the skill",
    "Load the skill",
    "undefined",
  ]) {
    assert.ok(!text.includes(wrong), wrong);
  }
  assert.ok(!/\n{3,}/.test(text));
});

test("the plugins index links each plugin once", () => {
  const text = pluginsMarkdown(getPlugins(getSkills()), siteUrl);
  assert.ok(text.startsWith("# Plugins\n"));
  for (const { name } of collections) {
    const link = `(https://skills.example.com/plugins/${name}.md)`;
    assert.equal(text.split(link).length - 1, 1, name);
  }
  assert.ok(!text.includes("xcode-skills"));
});

test("llms.txt says when to use the skills, before the link lists", () => {
  const skills = getSkills();
  const text = llmsTxt(skills, getPlugins(skills), getMods(), siteUrl);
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
  const skills = getSkills();
  const text = llmsTxt(skills, getPlugins(skills), getMods(), siteUrl);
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
  assert.ok(text.includes("(https://skills.example.com/plugins.md)"));
  assert.ok(text.includes("(https://skills.example.com/mods.md)"));
});

// howToUse names /mods/git-status.md as a bare address, not as (url), so it
// does not count here.
test("llms.txt links every mod's Markdown page once", () => {
  const skills = getSkills();
  const mods = getMods();
  const text = llmsTxt(skills, getPlugins(skills), mods, siteUrl);
  assert.ok(text.includes("\n## Mods\n"));
  for (const { name } of mods) {
    const link = `(https://skills.example.com/mods/${name}.md)`;
    assert.equal(text.split(link).length - 1, 1, name);
  }
});

test("a mod's Markdown says what it does, its settings and how to install it", () => {
  const gitStatus = getMods().find((mod) => mod.name === "git-status");
  assert.ok(gitStatus);
  const text = modMarkdown(gitStatus, siteUrl);
  assert.ok(text.startsWith("# Git Status (a Claude Code mod)\n"));
  assert.ok(text.includes(`> ${gitStatus.about}`));
  assert.ok(text.includes("Claude Code only"));
  assert.match(text, /^- Works in: Terminal and desktop$/m);
  assert.ok(text.includes("## What you see\n\n```text\n"));
  assert.ok(text.includes("- **Merge method** (`method`): "));
  assert.ok(text.includes("claude plugin install git-status@tartinerlabs"));
  assert.match(
    text,
    /^- Page: https:\/\/skills\.example\.com\/mods\/git-status$/m,
  );
  assert.ok(!/\n{3,}/.test(text));
});

test("the mods index links each mod once", () => {
  const mods = getMods();
  const text = modsMarkdown(mods, siteUrl);
  assert.ok(text.startsWith("# Mods for Claude Code\n"));
  for (const { name } of mods) {
    const link = `(https://skills.example.com/mods/${name}.md)`;
    assert.equal(text.split(link).length - 1, 1, name);
  }
});
