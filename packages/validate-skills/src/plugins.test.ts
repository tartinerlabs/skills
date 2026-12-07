import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  added,
  assertSomeError,
  buildFixture,
  demoDir,
  validateFixture,
  validSkill,
  version,
  writeJSONFile,
  writeTextFile,
} from "./fixture.ts";
import { validate } from "./main.ts";
import { agentPluginSchema, pluginManifests } from "./shared.ts";

test("flags plugin manifest version drift", (t) => {
  const root = buildFixture(t);
  writeJSONFile(join(root, pluginManifests[0]), {
    name: pluginManifests[0].split("/")[1],
    version: "9.9.9",
  });
  assertSomeError(validateFixture(root), "version `9.9.9`", version);
});

test("release-please syncs every plugin manifest via extra-files", () => {
  const releaseConfig = JSON.parse(
    readFileSync(
      join(import.meta.dirname, "../../../release-please-config.json"),
      "utf8",
    ),
  ) as {
    packages: Record<
      string,
      { "extra-files": { type: string; path: string; jsonpath: string }[] }
    >;
  };

  const syncedJSONPaths = new Set(
    releaseConfig.packages["."]["extra-files"]
      .filter((file) => file.type === "json" && file.jsonpath === "$.version")
      .map((file) => file.path),
  );

  for (const manifest of pluginManifests) {
    assert.ok(
      syncedJSONPaths.has(manifest),
      `${manifest} is missing from extra-files`,
    );
  }
});

// Codex skips symlinks when it copies a plugin into its cache, so a symlinked
// skill installs as nothing at all.
test("flags symlinked skill inside collection", (t) => {
  const root = buildFixture(t);
  writeTextFile(join(root, "shared/demo/SKILL.md"), validSkill);
  writeTextFile(join(root, "shared/demo/rules/foo.md"), "# Foo\n");
  rmSync(join(root, demoDir), { recursive: true });
  symlinkSync("../../../shared/demo", join(root, demoDir));
  assertSomeError(validateFixture(root), `${demoDir}: symlink inside a plugin`);
});

test("flags symlinked file anywhere in collection", (t) => {
  const root = buildFixture(t);
  writeTextFile(join(root, "agents/deps.md"), "# Deps\n");
  mkdirSync(join(root, "plugins/workflow/agents"), { recursive: true });
  symlinkSync(
    "../../../agents/deps.md",
    join(root, "plugins/workflow/agents/deps.md"),
  );
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/agents/deps.md: symlink inside a plugin",
  );
});

test("flags missing collection skill", (t) => {
  const root = buildFixture(t);
  rmSync(join(root, demoDir), { recursive: true });
  assertSomeError(
    validateFixture(root),
    "collections: lists `demo` which does not exist in plugins/workflow/skills/",
  );
});

test("flags skill not in collections table", (t) => {
  const root = buildFixture(t);
  const looseSkill = validSkill.replaceAll("name: demo", "name: loose");
  writeTextFile(
    join(root, "plugins/workflow/skills/loose/SKILL.md"),
    looseSkill,
  );
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/skills/loose: not part of the `workflow` collection",
  );
});

test("flags skill assigned to two collections", (t) => {
  const root = buildFixture(t);
  const errors = validate(root, [
    { name: "workflow", skills: [{ name: "demo", added }] },
    { name: "quality", skills: [{ name: "demo", added }] },
  ]);
  assertSomeError(
    errors,
    "collections: `demo` assigned to both `workflow` and `quality`",
  );
});

test("flags a skill whose added date is not YYYY-MM-DD", (t) => {
  const root = buildFixture(t);
  const errors = validate(root, [
    { name: "workflow", skills: [{ name: "demo", added: "last week" }] },
  ]);
  assertSomeError(
    errors,
    "collections: `demo` has added date `last week`, want YYYY-MM-DD",
  );
});

test("flags collection without skills directory", (t) => {
  const root = buildFixture(t);
  rmSync(join(root, "plugins/workflow/skills"), { recursive: true });
  assertSomeError(
    validateFixture(root),
    "plugins/workflow/skills: directory not found",
  );
});

// Codex refuses to install a plugin whose root `plugin.json` is not a valid
// Agent Plugins manifest, so each rule is enforced before release.
for (const testCase of [
  {
    name: "unsupported schema",
    manifest: {
      $schema: "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
      name: "workflow",
      version,
    },
    wantErr: "`$schema` must be",
  },
  {
    name: "wrong name",
    manifest: { $schema: agentPluginSchema, name: "other", version },
    wantErr: "`name` must be `workflow`",
  },
  {
    name: "unknown field",
    manifest: {
      $schema: agentPluginSchema,
      name: "workflow",
      version,
      skills: "./skills/",
    },
    wantErr: "`skills` is not an Agent Plugins manifest field",
  },
]) {
  test(`flags invalid agent plugin manifest: ${testCase.name}`, (t) => {
    const root = buildFixture(t);
    writeJSONFile(
      join(root, "plugins/workflow/plugin.json"),
      testCase.manifest,
    );
    assertSomeError(
      validateFixture(root),
      "plugins/workflow/plugin.json",
      testCase.wantErr,
    );
  });
}
