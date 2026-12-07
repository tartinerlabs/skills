import assert from "node:assert/strict";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collections } from "@repo/catalog";
import { onTestFinished, test } from "vitest";
import { getSkills } from "./skills";

const repoRoot = join(process.cwd(), "..", "..");

test("loads exactly the 31 skills in the collections table", () => {
  const skills = getSkills();
  assert.equal(skills.length, 31);
  assert.deepEqual(
    skills.map((skill) => skill.command),
    collections.flatMap((collection) =>
      collection.skills.map(({ name }) => `/${collection.name}:${name}`),
    ),
  );
});

test("reads site metadata, rules and the release version", () => {
  const security = getSkills().find((skill) => skill.name === "security");
  assert.ok(security);
  assert.equal(security.command, "/security:security");
  assert.equal(security.goal, "ship-code-safely");
  assert.ok(security.audience.length > 0);
  const ruleFiles = readdirSync(
    join(repoRoot, "plugins/security/skills/security/rules"),
  ).filter((file) => file.endsWith(".md"));
  assert.ok(ruleFiles.length > 0);
  assert.equal(security.ruleCount, ruleFiles.length);
  assert.ok(security.rules.every((rule) => rule.title !== ""));
  assert.match(security.version, /^\d+\.\d+\.\d+$/);
  assert.equal(security.source, "tartinerlabs/skills");
  assert.equal(security.author, "Tartiner Labs");
  assert.equal(security.origin, "official");
});

test("every skill has an illustration subject with one cobalt accent", () => {
  for (const skill of getSkills()) {
    assert.ok(skill.illustration, skill.name);
    assert.match(skill.illustration, /single cobalt accent\.$/, skill.name);
  }
});

test("sums up each rule in one sentence, from its Rule line or intro", () => {
  const skills = getSkills();
  const commit = skills.find((skill) => skill.name === "commit");
  const scope = commit?.rules.find((rule) => rule.name === "change-scope");
  assert.equal(scope?.summary, "Keep related changes in a single commit.");
  const setup = skills.find((skill) => skill.name === "setup");
  const biome = setup?.rules.find((rule) => rule.name === "biome");
  assert.equal(
    biome?.summary,
    "Linting + formatting replacement for ESLint and Prettier.",
  );
  const format = commit?.rules.find((rule) => rule.name === "message-format");
  assert.equal(
    format?.summary,
    "Write the subject in the family convention detection identified.",
  );
  for (const skill of skills) {
    for (const rule of skill.rules) {
      assert.ok(rule.summary, `${skill.name}/${rule.name} has no summary`);
      assert.doesNotMatch(rule.summary, /\*\*|`|\.md\b|rules\//);
    }
  }
});

test("reads the licence, a plain description and any sample output", () => {
  const skills = getSkills();
  const commit = skills.find((skill) => skill.name === "commit");
  assert.ok(commit);
  assert.equal(commit.license, "MIT");
  assert.match(commit.about, /^Creates clean commits/);
  assert.equal(commit.sampleOutput, null);
  const setup = skills.find((skill) => skill.name === "setup");
  assert.match(setup?.sampleOutput ?? "", /^## Setup Complete/);
  // The skills whose pages show sample output; add to it, never drop one.
  for (const name of ["deps", "setup"]) {
    const skill = skills.find((s) => s.name === name);
    assert.ok(skill?.sampleOutput, `${name} has no sample output`);
  }
});

test("leads each page with what the skill does, not routing text", () => {
  const skills = getSkills();
  for (const skill of skills) {
    assert.doesNotMatch(
      skill.about,
      /\b(Use when|Not for|Pair with)\b|\(use /,
      skill.name,
    );
    assert.doesNotMatch(skill.about, /^Covers\b/, skill.name);
  }
  const pricing = skills.find((skill) => skill.name === "regional-pricing");
  assert.ok(pricing);
  assert.ok(pricing.about.startsWith(pricing.shortDescription));
  const ux = skills.find((skill) => skill.name === "ux-psychology");
  assert.match(ux?.about ?? "", /^Applies UX psychology/);
});

// buildFixture copies the shipped skills and the release manifest into a
// temporary root, so a test can break one file without touching the repo.
function buildFixture(): string {
  const root = mkdtempSync(join(tmpdir(), "web-skills-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  for (const collection of collections) {
    const skills = join("plugins", collection.name, "skills");
    cpSync(join(repoRoot, skills), join(root, skills), { recursive: true });
  }
  cpSync(
    join(repoRoot, ".release-please-manifest.json"),
    join(root, ".release-please-manifest.json"),
  );
  return root;
}

function editFile(file: string, from: RegExp, to: string): void {
  const source = readFileSync(file, "utf8");
  assert.match(source, from);
  writeFileSync(file, source.replace(from, to));
}

const demoSkill = "plugins/security/skills/security/SKILL.md";

test("takes a rule's title from its heading when it has no frontmatter", () => {
  const root = buildFixture();
  const rulesDir = join(root, "plugins/security/skills/security/rules");
  const [file] = readdirSync(rulesDir).filter((name) => name.endsWith(".md"));
  assert.ok(file);
  writeFileSync(join(rulesDir, file), "# Plain heading\n\nBody.\n");
  const security = getSkills(root).find((skill) => skill.name === "security");
  const rule = security?.rules.find((r) => `${r.name}.md` === file);
  assert.equal(rule?.title, "Plain heading");
  assert.equal(rule?.impact, null);
});

test("throws on an unknown goal", () => {
  const root = buildFixture();
  editFile(join(root, demoSkill), /^ {2}goal: .+$/m, "  goal: tidy");
  assert.throws(() => getSkills(root), /security: unknown goal `tidy`/);
});

test("throws on an unknown audience", () => {
  const root = buildFixture();
  editFile(
    join(root, demoSkill),
    /^ {2}audience: .+$/m,
    "  audience: engineers",
  );
  assert.throws(
    () => getSkills(root),
    /security: unknown audience `engineers`/,
  );
});

test("throws on a missing title", () => {
  const root = buildFixture();
  editFile(join(root, demoSkill), /^ {2}title: .+\n/m, "");
  assert.throws(
    () => getSkills(root),
    /security: SKILL.md has no `metadata.title`/,
  );
});

test("dates each skill from the catalog", () => {
  for (const skill of getSkills()) {
    assert.match(skill.added, /^\d{4}-\d{2}-\d{2}$/, skill.name);
  }
});
