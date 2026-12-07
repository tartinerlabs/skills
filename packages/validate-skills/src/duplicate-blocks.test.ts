import { join } from "node:path";
import { test } from "node:test";
import {
  addSecondSkill,
  assertNoErrors,
  assertSomeError,
  buildFixture,
  demoDir,
  twoSkillCollections,
  validateFixture,
  validSkill,
  writeTextFile,
} from "./fixture.ts";
import { validate } from "./main.ts";

const sharedProse = [
  "Classify the request before acting, and default to read-only when the",
  "intent is ambiguous or diagnostic. Produce an evidence-backed report",
  "and make no file edits at all.",
].join("\n");

test("flags block duplicated across skills", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\n${sharedProse}\n`,
  );
  addSecondSkill(root, "other", sharedProse);
  assertSomeError(
    validate(root, twoSkillCollections("other")),
    "block duplicated from",
  );
});

// Frontmatter is blanked rather than cut, so the reported offset points at the
// block's real line in the file rather than several lines above it.
test("duplicate block reports real line number", (t) => {
  const root = buildFixture(t);
  const source = `${validSkill}\n${sharedProse}\n`;
  writeTextFile(join(root, demoDir, "SKILL.md"), source);
  addSecondSkill(root, "other", sharedProse);

  const want =
    1 + source.slice(0, source.indexOf(sharedProse)).split("\n").length - 1;
  assertSomeError(
    validate(root, twoSkillCollections("other")),
    `${demoDir}/SKILL.md:${want}`,
  );
});

// Within one skill, repetition is legitimate — the per-language references/
// guides restate a caveat with local context on purpose.
test("allows same block repeated within one skill", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\n${sharedProse}\n`,
  );
  writeTextFile(
    join(root, demoDir, "rules/foo.md"),
    `# Foo\n\n${sharedProse}\n`,
  );
  assertNoErrors(validateFixture(root));
});

// A one-line shared fact is shared vocabulary, not a duplicated instruction.
test("allows short shared line across skills", (t) => {
  const root = buildFixture(t);
  const shared =
    "Detect the package manager from the lockfile, in this order: pnpm, bun, yarn, npm. With no lockfile, ask.";
  writeTextFile(join(root, demoDir, "SKILL.md"), `${validSkill}\n${shared}\n`);
  addSecondSkill(root, "other", shared);
  assertNoErrors(validate(root, twoSkillCollections("other")));
});

// Two skills quoting the same command is not duplicated guidance.
test("allows shared fenced code across skills", (t) => {
  const root = buildFixture(t);
  const shared = [
    "```bash",
    "pip-audit                       # audit the current environment",
    "pip-audit -r requirements.txt   # audit a requirements file",
    "```",
  ].join("\n");
  writeTextFile(join(root, demoDir, "SKILL.md"), `${validSkill}\n${shared}\n`);
  addSecondSkill(root, "other", shared);
  assertNoErrors(validate(root, twoSkillCollections("other")));
});
