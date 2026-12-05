import assert from "node:assert/strict";
import { test } from "node:test";
import { collections } from "@repo/validate-skills/catalog";
import { channelIds, channels, installSummary } from "./channels.ts";

const targets = collections.flatMap((collection) =>
  collection.skills.map((skill) => ({ collection: collection.name, skill })),
);

test("lists the channels in the site's order, Claude app first", () => {
  assert.deepEqual(Object.keys(channels), [...channelIds]);
  assert.equal(channelIds[0], "claude-app");
});

test("only skills.sh installs a single skill", () => {
  for (const id of channelIds) {
    assert.equal(
      channels[id].scope,
      id === "skills-sh" ? "skill" : "collection",
    );
  }
});

test("gives every channel steps for every shipped skill", () => {
  for (const id of channelIds) {
    assert.match(channels[id].source, /^https:\/\//);
    for (const target of targets) {
      const steps = channels[id].steps(target);
      assert.ok(steps.length > 0);
      const text = steps.map((step) => `${step.text} ${step.code ?? ""}`);
      assert.ok(text.every((line) => !line.includes("undefined")));
    }
  }
});

test("names the collection or skill a step installs", () => {
  const target = { collection: "workflow", skill: "commit" };
  assert.ok(
    channels["claude-code"]
      .steps(target)
      .some(
        (step) => step.code === "claude plugin install workflow@tartinerlabs",
      ),
  );
  assert.ok(
    channels["skills-sh"]
      .steps(target)
      .some((step) => step.code?.includes("tartinerlabs/skills/commit")),
  );
});

test("never installs for every agent with skills.sh", () => {
  for (const target of targets) {
    for (const step of channels["skills-sh"].steps(target)) {
      assert.doesNotMatch(step.code ?? "", /-a '\*'|--all\b/);
    }
  }
});

test("says what one install brings in", () => {
  const commit = { collection: "workflow", skill: "commit" };
  assert.equal(
    installSummary("codex", commit),
    "Installs the Workflow collection — all six skills",
  );
  assert.equal(
    installSummary("claude-app", { collection: "security", skill: "deps" }),
    "Installs the Security collection — both skills",
  );
  assert.equal(
    installSummary("skills-sh", commit),
    "Installs commit on its own",
  );
});
