import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import { channelIds, channels, installSummary, installText } from "./channels";

const repoRoot = join(process.cwd(), "..", "..");

function readRepoFile(...path: string[]): string {
  return readFileSync(join(repoRoot, ...path), "utf8");
}

const targets = collections.flatMap((collection) =>
  collection.skills.map(({ name }) => ({
    collection: collection.name,
    skill: name,
  })),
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
    "Installs the Workflow plugin — all seven skills",
  );
  assert.equal(
    installSummary("claude-app", { collection: "security", skill: "deps" }),
    "Installs the Security plugin — both skills",
  );
  assert.equal(
    installSummary("skills-sh", commit),
    "Installs commit on its own",
  );
});

test("copies the install codes, not the ones that use the skill", () => {
  const commit = { collection: "workflow", skill: "commit" };
  assert.equal(
    installText("claude-code", commit),
    "claude plugin marketplace add tartinerlabs/skills\nclaude plugin install workflow@tartinerlabs",
  );
  assert.equal(
    installText("opencode", commit),
    "opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/workflow'",
  );
  for (const id of channelIds) {
    for (const target of targets) {
      assert.notEqual(installText(id, target), "", id);
    }
  }
});

test("labels the copy button with what it copies", () => {
  const commit = { collection: "workflow", skill: "commit" };
  for (const id of channelIds) {
    const lines = installText(id, commit).split("\n").length;
    const label = channels[id].copyLabel;
    assert.match(label, /^Copy /, id);
    assert.equal(/\bboth\b/.test(label), lines === 2, id);
    assert.equal(
      /\bcommands?\b/.test(label),
      id !== "claude-app" && id !== "cursor",
      id,
    );
  }
});

test("marks only the channels tried on a real client as verified", () => {
  const verified = channelIds.filter((id) => channels[id].verified);
  assert.deepEqual(verified, ["claude-code", "opencode", "skills-sh"]);
});

test("installs from the marketplace the manifests name", () => {
  for (const file of [
    [".claude-plugin", "marketplace.json"],
    [".agents", "plugins", "marketplace.json"],
  ]) {
    const { name } = JSON.parse(readRepoFile(...file));
    for (const id of ["claude-code", "codex"] as const) {
      const steps = channels[id].steps({
        collection: "workflow",
        skill: "commit",
      });
      assert.ok(
        steps.some((step) => step.code?.endsWith(` workflow@${name}`)),
        `${id} does not install from ${name}`,
      );
    }
  }
});

test("keeps the README's install commands in step with the site", () => {
  const readme = readRepoFile("README.md");
  for (const collection of collections) {
    const [first, second] = collection.skills.map((skill) => skill.name);
    for (const id of channelIds) {
      if (channels[id].scope !== "collection") continue;
      const codes = (skill: string) =>
        channels[id]
          .steps({ collection: collection.name, skill })
          .map((step) => step.code);
      // A collection with one skill is compared against a made-up name.
      const other = codes(second ?? "another-skill");
      // Codes that name the skill (e.g. `/workflow:commit`) are per skill and
      // stay out of the README; the rest must appear there verbatim.
      for (const [index, code] of codes(first).entries()) {
        if (!code || other[index] !== code) continue;
        assert.ok(readme.includes(code), `README is missing: ${code}`);
      }
    }
  }
  for (const step of channels["skills-sh"].steps({
    collection: "workflow",
    skill: "commit",
  })) {
    if (step.code) assert.ok(readme.includes(step.code));
  }
});
