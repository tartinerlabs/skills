import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";
import { readIllustrationSubject } from "./mod-images";
import { getMods } from "./mods";

const repoRoot = join(process.cwd(), "..", "..");
const mods = getMods();

test("every mod in the marketplace is listed, in its order, and nothing else", () => {
  const marketplace = JSON.parse(
    readFileSync(join(repoRoot, ".claude-plugin/marketplace.json"), "utf8"),
  ) as { plugins: { name: string; source: string }[] };
  assert.deepEqual(
    mods.map((mod) => mod.name),
    marketplace.plugins
      .filter((plugin) => plugin.source.startsWith("./mods/"))
      .map((plugin) => plugin.name),
  );
  const folders = readdirSync(join(repoRoot, "mods"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(mods.map((mod) => mod.name).sort(), folders);
});

test("each mod says what it does, where it shows and what you see", () => {
  for (const mod of mods) {
    assert.ok(mod.title.length > 0, mod.name);
    assert.ok(mod.summary.length > 0, mod.name);
    assert.ok(mod.about.length > 0, mod.name);
    assert.ok(mod.shows.length > 0, mod.name);
    assert.ok(!mod.details.startsWith("```"), mod.name);
    assert.ok(!mod.details.startsWith("|"), mod.name);
    assert.ok(mod.example === null || !mod.example.includes("```"), mod.name);
    assert.match(
      mod.notesUrl,
      /^https:\/\/github\.com\/tartinerlabs\/skills\/blob\/main\/mods\/README\.md#.*-.+/,
      mod.name,
    );
  }
});

test("each mod says whether it works in the terminal, the desktop app or both", () => {
  const terminalOnly = mods
    .filter((mod) => mod.worksIn === "Terminal only")
    .map((mod) => mod.name);
  assert.deepEqual(terminalOnly, ["auto-session-name", "limit-watch"]);
  const gitStatus = mods.find((mod) => mod.name === "git-status");
  assert.equal(gitStatus?.worksIn, "Terminal and desktop");
  assert.deepEqual(gitStatus?.places, ["Terminal", "Desktop"]);
  const limitWatch = mods.find((mod) => mod.name === "limit-watch");
  assert.deepEqual(limitWatch?.places, ["Terminal"]);
  assert.deepEqual(gitStatus?.shows, ["Band above the prompt", "toasts"]);
});

test("the mods carry their own version line and licence", () => {
  const manifest = JSON.parse(
    readFileSync(join(repoRoot, ".release-please-manifest.json"), "utf8"),
  ) as Record<string, string>;
  for (const mod of mods) {
    assert.equal(mod.version, manifest.mods, mod.name);
    assert.equal(mod.license, "MIT", mod.name);
  }
});

test("a mod's settings come from its plugin.json", () => {
  const gitStatus = mods.find((mod) => mod.name === "git-status");
  assert.deepEqual(gitStatus?.settings, [
    {
      key: "method",
      title: "Merge method",
      description: "How /merge merges the pull request.",
      options: ["merge", "squash", "rebase"],
      default: "merge",
    },
  ]);
  const autoResume = mods.find((mod) => mod.name === "auto-resume");
  assert.deepEqual(autoResume?.settings, []);
});

test("each mod has an illustration subject that stays out of its page", () => {
  const readme = readFileSync(join(repoRoot, "mods/README.md"), "utf8");
  for (const mod of mods) {
    const subject = readIllustrationSubject(readme, mod.name);
    assert.ok(subject !== null && subject.length > 0, mod.name);
    assert.ok(!mod.details.includes("illustration:"), mod.name);
    assert.ok(!mod.details.includes("<!--"), mod.name);
  }
});
