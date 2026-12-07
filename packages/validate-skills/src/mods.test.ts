import { join } from "node:path";
import { test } from "node:test";
import {
  addMod,
  assertNoErrors,
  assertSomeError,
  buildFixture,
  marketplaceEntry,
  validateFixture,
  version,
  writeJSONFile,
  writeTextFile,
} from "./fixture.ts";
import { modsDir } from "./shared.ts";

test("passes with a fully listed mod", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  assertNoErrors(validateFixture(root));
});

test("flags a mod missing from the Claude marketplace", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  const marketplace = ".claude-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [marketplaceEntry(marketplace, "workflow")],
  });
  assertSomeError(validateFixture(root), "lists mods none, want clock");
});

test("flags a mod missing from release-please extra-files", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  writeJSONFile(join(root, "release-please-config.json"), {
    packages: { mods: { "extra-files": [] } },
  });
  assertSomeError(
    validateFixture(root),
    "`mods/clock/.claude-plugin/plugin.json` is missing from the mods package's extra-files",
  );
});

test("flags a mod version that drifts", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  writeJSONFile(join(root, modsDir, "clock/.claude-plugin/plugin.json"), {
    name: "clock",
    version: "0.0.9",
  });
  assertSomeError(validateFixture(root), "version `0.0.9`", "0.1.0");
});

test("flags a mod missing from the mods README table", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  writeTextFile(join(root, modsDir, "README.md"), "# Mods\n");
  assertSomeError(
    validateFixture(root),
    "mods/README.md: mods table lists none, want clock",
  );
});

test("flags a mod listed twice in the Claude marketplace", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  const marketplace = ".claude-plugin/marketplace.json";
  writeJSONFile(join(root, marketplace), {
    plugins: [
      marketplaceEntry(marketplace, "workflow"),
      marketplaceEntry(marketplace, "clock", `./${modsDir}/clock`),
      marketplaceEntry(marketplace, "clock", `./${modsDir}/clock`),
    ],
  });
  assertSomeError(validateFixture(root), "lists mods clock, clock, want clock");
});

test("flags a missing mods version in the release manifest", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  writeJSONFile(join(root, ".release-please-manifest.json"), { ".": version });
  assertSomeError(validateFixture(root), "missing `mods` version");
});

test("flags extra-files for a mod that no longer exists", (t) => {
  const root = buildFixture(t);
  addMod(root, "clock");
  writeJSONFile(join(root, "release-please-config.json"), {
    packages: {
      mods: {
        "extra-files": ["clock", "gone"].map((name) => ({
          type: "json",
          path: `${name}/.claude-plugin/plugin.json`,
          jsonpath: "$.version",
        })),
      },
    },
  });
  assertSomeError(
    validateFixture(root),
    "lists `gone/.claude-plugin/plugin.json`, which is not a mod",
  );
});
