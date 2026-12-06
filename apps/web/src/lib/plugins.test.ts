import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import { readPluginSubject } from "./illustration-subjects";
import { getPlugins } from "./plugins";
import { getSkills } from "./skills";

const plugins = getPlugins(getSkills());

test("there is a plugin for every collection, and only those", () => {
  assert.deepEqual(
    plugins.map((plugin) => plugin.name),
    collections.map((collection) => collection.name),
  );
  assert.ok(!plugins.some((plugin) => plugin.name === "xcode-skills"));
  for (const collection of collections) {
    const plugin = plugins.find((p) => p.name === collection.name);
    assert.equal(plugin?.skills.length, collection.skills.length);
  }
});

test("each plugin's skills are its own", () => {
  for (const plugin of plugins) {
    for (const skill of plugin.skills) {
      assert.equal(skill.collection, plugin.name, skill.name);
    }
  }
});

test("the words are plain sentences", () => {
  for (const plugin of plugins) {
    for (const words of [plugin.about, plugin.short]) {
      assert.ok(words.length > 0, plugin.name);
      assert.ok(words.endsWith("."), plugin.name);
      assert.ok(!words.includes("["), plugin.name);
    }
  }
});

// The drawing pipeline reads each plugin's subject from its README.md with
// readPluginSubject, so the test reads it the same way: every README carries
// exactly one, under the H1, written in the shared style.
test("every plugin README has one illustration subject with one cobalt accent", () => {
  const repoRoot = join(process.cwd(), "..", "..");
  for (const plugin of plugins) {
    const readme = readFileSync(
      join(repoRoot, "plugins", plugin.name, "README.md"),
      "utf8",
    );
    assert.equal(
      [...readme.matchAll(/<!--\s*illustration:/g)].length,
      1,
      plugin.name,
    );
    assert.match(
      readPluginSubject(readme) ?? "",
      /single cobalt accent\.$/,
      plugin.name,
    );
  }
});
