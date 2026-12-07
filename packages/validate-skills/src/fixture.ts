// A minimal valid repo for the validator tests, and helpers to change it.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestContext } from "node:test";
import type { Collection } from "@repo/catalog";
import { validate } from "./main.ts";
import {
  agentPluginManifest,
  agentPluginSchema,
  codexExtension,
  marketplaces,
  modsDir,
  pluginManifests,
  skillsShFile,
} from "./shared.ts";

export const version = "1.0.0";

export const demoDir = "plugins/workflow/skills/demo";

export const added = "2026-01-01";

// The fixture ships a single skill (`demo`) in one collection plugin, standing
// in for the real collections table.
const fixtureCollections: Collection[] = [
  { name: "workflow", skills: [{ name: "demo", added }] },
];

// Every fixture-backed validate call swaps the real collections table for the
// fixture's one-collection stand-in.
export function validateFixture(root: string): string[] {
  return validate(root, fixtureCollections);
}

export const validSkill = [
  "---",
  "name: demo",
  "description: A demo skill for tests.",
  "license: MIT",
  "allowed-tools: Read Bash(git:*)",
  "model: haiku",
  "effort: low",
  "compatibility: Requires git",
  "metadata:",
  "  short-description: A demo skill.",
  "  title: Try a demo",
  "  goal: keep-code-tidy",
  "  audience: developers, designers",
  "---",
  "",
  "You are a demo skill. Read `rules/foo.md` before proceeding.",
  "",
  "| Rule | File |",
  "|------|------|",
  "| Foo | `rules/foo.md` |",
  "",
].join("\n");

export function writeJSONFile(path: string, value: unknown): void {
  writeTextFile(path, JSON.stringify(value, null, 2));
}

export function writeTextFile(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

// Build a minimal but fully valid repo so each test can mutate one thing.
export function buildFixture(t: TestContext): string {
  const root = mkdtempSync(join(tmpdir(), "validate-skills-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  writeJSONFile(join(root, ".release-please-manifest.json"), { ".": version });

  writeTextFile(join(root, demoDir, "SKILL.md"), validSkill);
  writeTextFile(join(root, demoDir, "rules/foo.md"), "# Foo\n");

  for (const manifest of pluginManifests) {
    const name = manifest.split("/")[1];
    const fields: Record<string, string> = {
      name: manifest.endsWith("package.json") ? `tartinerlabs-${name}` : name,
      version,
    };
    if (manifest === agentPluginManifest(name)) {
      writeRootManifest(root, {}, undefined, name);
      continue;
    }
    writeJSONFile(join(root, manifest), fields);
  }
  for (const marketplace of marketplaces) {
    writeJSONFile(join(root, marketplace), {
      name: "tartinerlabs",
      plugins: [marketplaceEntry(marketplace, "workflow")],
    });
  }
  listSkills(root, ["demo"]);

  return root;
}

// Codex's marketplace writes a local source as an object; the others as a path.
export function marketplaceEntry(
  marketplace: string,
  name: string,
  source = `./plugins/${name}`,
): Record<string, unknown> {
  return {
    name,
    source: marketplace.startsWith(".agents/")
      ? { source: "local", path: source }
      : source,
  };
}

// listSkills writes the files that list the workflow collection's skills:
// the skills.sh grouping and the plugin and root README tables.
export function listSkills(root: string, names: string[]): void {
  writeJSONFile(join(root, skillsShFile), {
    groupings: [{ title: "Workflow", skills: names }],
  });
  writeTextFile(
    join(root, "plugins/workflow/README.md"),
    [
      "# workflow",
      "",
      "Workflow skills.",
      "",
      ...names.map((name) => `| [${name}](skills/${name}) | |`),
      "",
    ].join("\n"),
  );
  writeTextFile(
    join(root, "README.md"),
    names
      .map((name) => `| [${name}](plugins/workflow/skills/${name}) | |`)
      .join("\n"),
  );
}

export function assertNoErrors(errors: string[]): void {
  assert.equal(
    errors.length,
    0,
    `expected no errors, got:\n${errors.join("\n")}`,
  );
}

// assertSomeError fails unless at least one error contains every substring.
export function assertSomeError(
  errors: string[],
  ...substrings: string[]
): void {
  const matched = errors.some((error) =>
    substrings.every((substring) => error.includes(substring)),
  );
  assert.ok(
    matched,
    `no error matching ${JSON.stringify(substrings)} in:\n${errors.join("\n")}`,
  );
}
// secondSkill builds a valid SKILL.md for an extra fixture skill, so the
// cross-skill checks have two skills to compare.
function secondSkill(name: string, body: string): string {
  return [
    "---",
    `name: ${name}`,
    "description: Another demo skill for tests.",
    "license: MIT",
    "allowed-tools: Read",
    "model: haiku",
    "effort: low",
    "compatibility: Requires nothing",
    "metadata:",
    "  short-description: Another demo skill.",
    "  title: Try another demo",
    "  goal: ship-code-safely",
    "  audience: developers",
    "---",
    "",
    body,
    "",
    "| Rule | File |",
    "|------|------|",
    "| Bar | `rules/bar.md` |",
    "",
  ].join("\n");
}

// addSecondSkill writes a second skill into the fixture's collection.
export function addSecondSkill(root: string, name: string, body: string): void {
  listSkills(root, ["demo", name]);
  writeTextFile(
    join(root, "plugins/workflow/skills", name, "SKILL.md"),
    secondSkill(name, body),
  );
  writeTextFile(
    join(root, "plugins/workflow/skills", name, "rules/bar.md"),
    "# Bar\n",
  );
}

export function twoSkillCollections(name: string): Collection[] {
  return [
    {
      name: "workflow",
      skills: [
        { name: "demo", added },
        { name, added },
      ],
    },
  ];
}

// The root plugin.json owns a collection's identity; every copy must match it.
export function setRootDescription(root: string, description: string): void {
  writeRootManifest(root, { description });
}

// writeRootManifest writes a collection's root plugin.json (workflow unless
// named) with a minimal Codex interface, then any fields given.
export function writeRootManifest(
  root: string,
  fields: Record<string, unknown>,
  codexInterface: Record<string, unknown> = { displayName: "Workflow" },
  name = "workflow",
): void {
  writeJSONFile(join(root, agentPluginManifest(name)), {
    $schema: agentPluginSchema,
    name,
    version,
    extensions: { [codexExtension]: { interface: codexInterface } },
    ...fields,
  });
}

// A complete mod: its manifest, marketplace entry, release-please entry and
// README row.
export function addMod(root: string, name: string): void {
  writeJSONFile(join(root, modsDir, name, ".claude-plugin/plugin.json"), {
    name,
    version: "0.1.0",
  });
  writeJSONFile(join(root, ".release-please-manifest.json"), {
    ".": version,
    mods: "0.1.0",
  });
  writeJSONFile(join(root, "release-please-config.json"), {
    packages: {
      mods: {
        "extra-files": [
          {
            type: "json",
            path: `${name}/.claude-plugin/plugin.json`,
            jsonpath: "$.version",
          },
        ],
      },
    },
  });
  const marketplace = ".claude-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [
      marketplaceEntry(marketplace, "workflow"),
      marketplaceEntry(marketplace, name, `./${modsDir}/${name}`),
    ],
  });
  writeTextFile(
    join(root, modsDir, "README.md"),
    `| | Mod |\n| --- | --- |\n| ⏱ | [${name}](#-${name}) |\n`,
  );
}
