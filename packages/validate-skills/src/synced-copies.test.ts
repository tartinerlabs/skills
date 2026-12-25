import { join } from "node:path";
import { test } from "node:test";
import {
  assertNoErrors,
  assertSomeError,
  buildFixture,
  marketplaceEntry,
  setRootDescription,
  validateFixture,
  version,
  writeJSONFile,
  writeRootManifest,
  writeTextFile,
} from "./fixture.ts";
import {
  agentPluginManifest,
  agentPluginSchema,
  codexExtension,
  modsDir,
  skillsShFile,
} from "./shared.ts";

test("flags a channel manifest whose description differs from the root", (t) => {
  const root = buildFixture(t);
  setRootDescription(root, "Workflow skills");
  writeJSONFile(join(root, "plugins/workflow/.cursor-plugin/plugin.json"), {
    name: "workflow",
    version,
    description: "Something else",
  });
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/.cursor-plugin/plugin.json",
    "`description` differs",
  );
});

test("flags a channel manifest with the wrong name", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, "plugins/workflow/.claude-plugin/plugin.json"), {
    name: "flow",
    version,
  });
  assertSomeError(validateFixture(root), "`name` must be `workflow`");
});

test("flags a package.json version that drifts", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, "plugins/workflow/package.json"), {
    name: "tartinerlabs-workflow",
    version: "0.0.1",
  });
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/package.json",
    "version `0.0.1`",
  );
});

test("flags a marketplace description that differs from the root", (t) => {
  const root = buildFixture(t);
  setRootDescription(root, "Workflow skills");
  writeJSONFile(join(root, ".agents/plugins/marketplace.json"), {
    plugins: [
      {
        ...marketplaceEntry(".agents/plugins/marketplace.json", "workflow"),
        description: "Workflow",
      },
    ],
  });
  assertSomeError(
    validateFixture(root),
    ".agents/plugins/marketplace.json",
    "`workflow` description differs",
  );
});

test("flags a collection missing from a marketplace", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, ".cursor-plugin/marketplace.json"), { plugins: [] });
  assertSomeError(
    validateFixture(root),
    ".cursor-plugin/marketplace.json",
    "lists `workflow` 0 times",
  );
});

test("flags a mod listed outside the Claude marketplace", (t) => {
  const root = buildFixture(t);
  const marketplace = ".cursor-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [
      marketplaceEntry(marketplace, "workflow"),
      marketplaceEntry(marketplace, "clock", `./${modsDir}/clock`),
    ],
  });
  assertSomeError(validateFixture(root), "mods are Claude Code only");
});

test("flags a skills.sh grouping out of step with the collection", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, skillsShFile), {
    groupings: [{ title: "Workflow", skills: ["demo", "gone"] }],
  });
  assertSomeError(
    validateFixture(root),
    "`workflow` grouping lists demo, gone, want demo",
  );
});

test("flags a skills.sh grouping description that differs", (t) => {
  const root = buildFixture(t);
  setRootDescription(root, "Workflow skills");
  writeJSONFile(join(root, skillsShFile), {
    groupings: [{ title: "Workflow", description: "Other.", skills: ["demo"] }],
  });
  assertSomeError(validateFixture(root), "`workflow` description differs");
});

test("allows a skills.sh description that only adds a full stop", (t) => {
  const root = buildFixture(t);
  setRootDescription(root, "Workflow skills");
  writeJSONFile(join(root, skillsShFile), {
    groupings: [
      { title: "Workflow", description: "Workflow skills.", skills: ["demo"] },
    ],
  });
  assertNoErrors(validateFixture(root));
});

test("flags a plugin README whose skill table drifts", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, "plugins/workflow/README.md"),
    "# workflow\n\nWorkflow skills.\n\n| [old](skills/old) | |\n",
  );
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/README.md: skills table lists old, want demo",
  );
});

test("flags a plugin README that opens with another description", (t) => {
  const root = buildFixture(t);
  setRootDescription(root, "Git skills");
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/README.md: the opening line differs",
  );
});

test("flags a root README missing a skill", (t) => {
  const root = buildFixture(t);
  writeTextFile(join(root, "README.md"), "# Skills\n");
  assertSomeError(validateFixture(root), "README.md", "missing: workflow/demo");
});

test("flags a Codex skill list out of step with the collection", (t) => {
  const root = buildFixture(t);
  writeRootManifest(
    root,
    {},
    {
      longDescription: "Workflow skills.\n\nIncludes 2 skills: demo, gone.",
    },
  );
  assertSomeError(
    validateFixture(root),
    "lists 2 skills (demo, gone), want 1 (demo)",
  );
});

test("flags a package.json with the wrong name", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, "plugins/workflow/package.json"), {
    name: "workflow",
    version,
  });
  assertSomeError(
    validateFixture(root),
    "`name` must be `tartinerlabs-workflow`",
  );
});

test("flags an author that differs from the root", (t) => {
  const root = buildFixture(t);
  writeRootManifest(root, {
    author: { name: "Tartiner Labs", url: "https://example.com/a" },
  });
  writeJSONFile(
    join(root, "plugins/workflow/.antigravity-plugin/plugin.json"),
    {
      name: "workflow",
      version,
      author: { name: "Someone", url: "https://example.com/b" },
    },
  );
  const errors = validateFixture(root);
  assertSomeError(errors, "`author.name` differs");
  assertSomeError(errors, "`author.url` differs");
});

test("flags a Codex websiteURL that differs from the homepage", (t) => {
  const root = buildFixture(t);
  writeRootManifest(
    root,
    { homepage: "https://example.com/home" },
    { websiteURL: "https://example.com" },
  );
  assertSomeError(
    validateFixture(root),
    "`websiteURL` differs from `homepage`",
  );
});

test("flags a root manifest without a Codex interface", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, agentPluginManifest("workflow")), {
    $schema: agentPluginSchema,
    name: "workflow",
    version,
  });
  assertSomeError(
    validateFixture(root),
    `extensions["${codexExtension}"].interface`,
    "missing",
  );
});

test("flags a marketplace entry with the wrong source", (t) => {
  const root = buildFixture(t);
  const marketplace = ".claude-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [marketplaceEntry(marketplace, "workflow", "./plugins/other")],
  });
  assertSomeError(validateFixture(root), "source is `./plugins/other`");
});

test("flags a marketplace plugin that is not a collection", (t) => {
  const root = buildFixture(t);
  const marketplace = ".cursor-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [
      marketplaceEntry(marketplace, "workflow"),
      marketplaceEntry(marketplace, "ghost"),
    ],
  });
  assertSomeError(
    validateFixture(root),
    "`ghost` is not in the collections table",
  );
});

test("accepts a marketplace plugin from a submodule", (t) => {
  const root = buildFixture(t);
  const marketplace = ".claude-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [
      marketplaceEntry(marketplace, "workflow"),
      marketplaceEntry(
        marketplace,
        "app-store-cli",
        "./plugins/app-store-cli/skills",
      ),
    ],
  });
  assertNoErrors(validateFixture(root));
});

test("flags a skills.sh grouping that is not a collection", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, skillsShFile), {
    groupings: [
      { title: "Workflow", skills: ["demo"] },
      { title: "Extras", skills: [] },
    ],
  });
  assertSomeError(
    validateFixture(root),
    "grouping `Extras` is not a collection",
  );
});

test("flags a collection with two skills.sh groupings", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, skillsShFile), {
    groupings: [
      { title: "Workflow", skills: ["demo"] },
      { title: "Workflow", skills: ["gone"] },
    ],
  });
  assertSomeError(validateFixture(root), "has 2 groupings for `workflow`");
});

test("flags a skill listed twice in a skills.sh grouping", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, skillsShFile), {
    groupings: [{ title: "Workflow", skills: ["demo", "demo"] }],
  });
  assertSomeError(
    validateFixture(root),
    "grouping lists demo, demo, want demo",
  );
});

test("flags a Codex long description that opens with another description", (t) => {
  const root = buildFixture(t);
  writeRootManifest(
    root,
    { description: "Workflow skills" },
    { longDescription: "Git helpers.\n\nIncludes 1 skill: demo." },
  );
  assertSomeError(validateFixture(root), "does not open with the description");
});

test("flags a Codex long description without the skill sentence", (t) => {
  const root = buildFixture(t);
  writeRootManifest(
    root,
    {},
    {
      longDescription: "Workflow skills.\n\nIncludes one skill.",
    },
  );
  assertSomeError(validateFixture(root), "must list the skills as");
});
