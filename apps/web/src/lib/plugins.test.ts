import assert from "node:assert/strict";
import { collections } from "@repo/catalog";
import { test } from "vitest";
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

test("every plugin has an illustration subject with one cobalt accent", () => {
  for (const plugin of plugins) {
    assert.match(plugin.illustration, /single cobalt accent\.$/, plugin.name);
  }
});
