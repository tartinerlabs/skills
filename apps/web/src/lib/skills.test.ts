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
import { type TestContext, test } from "node:test";
import { collections } from "@repo/validate-skills/catalog";
import { getSkills } from "#lib/skills";

const repoRoot = join(process.cwd(), "..", "..");

test("loads exactly the 20 skills in the collections table", () => {
  const skills = getSkills();
  assert.equal(skills.length, 20);
  assert.deepEqual(
    skills.map((skill) => skill.command),
    collections.flatMap((collection) =>
      collection.skills.map((name) => `/${collection.name}:${name}`),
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
});

// buildFixture copies the shipped skills and the release manifest into a
// temporary root, so a test can break one file without touching the repo.
function buildFixture(t: TestContext): string {
  const root = mkdtempSync(join(tmpdir(), "web-skills-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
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

test("takes a rule's title from its heading when it has no frontmatter", (t) => {
  const root = buildFixture(t);
  const rulesDir = join(root, "plugins/security/skills/security/rules");
  const [file] = readdirSync(rulesDir).filter((name) => name.endsWith(".md"));
  assert.ok(file);
  writeFileSync(join(rulesDir, file), "# Plain heading\n\nBody.\n");
  const security = getSkills(root).find((skill) => skill.name === "security");
  const rule = security?.rules.find((r) => `${r.name}.md` === file);
  assert.equal(rule?.title, "Plain heading");
  assert.equal(rule?.impact, null);
});

test("throws on an unknown goal", (t) => {
  const root = buildFixture(t);
  editFile(join(root, demoSkill), /^ {2}goal: .+$/m, "  goal: tidy");
  assert.throws(() => getSkills(root), /security: unknown goal `tidy`/);
});

test("throws on an unknown audience", (t) => {
  const root = buildFixture(t);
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

test("throws on a missing title", (t) => {
  const root = buildFixture(t);
  editFile(join(root, demoSkill), /^ {2}title: .+\n/m, "");
  assert.throws(
    () => getSkills(root),
    /security: SKILL.md has no `metadata.title`/,
  );
});

test("dates each skill from git history, and gives null without it", (t) => {
  for (const skill of getSkills()) {
    assert.match(skill.added ?? "", /^\d{4}-\d{2}-\d{2}T/, skill.name);
  }
  const root = buildFixture(t);
  assert.ok(getSkills(root).every((skill) => skill.added === null));
});
