import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  assertNoErrors,
  assertSomeError,
  buildFixture,
  demoDir,
  validateFixture,
  validSkill,
  writeTextFile,
} from "./fixture.ts";
import {
  countLines,
  maxCompatibilityLen,
  maxRuleLines,
  maxSkillLines,
} from "./skills.ts";

test("passes on valid fixture", (t) => {
  const root = buildFixture(t);
  assertNoErrors(validateFixture(root));
});

// writeDemoSkill rewrites the fixture's demo SKILL.md with one frontmatter
// line replaced (or dropped, when replacement is empty).
function writeDemoSkill(root: string, line: string, replacement: string): void {
  assert.ok(
    validSkill.includes(`${line}\n`),
    `fixture skill has no line ${JSON.stringify(line)}`,
  );
  const source = validSkill.replace(`${line}\n`, replacement);
  writeTextFile(join(root, demoDir, "SKILL.md"), source);
}

for (const testCase of [
  {
    name: "license",
    line: "license: MIT",
    wantErr: "frontmatter missing `license`",
  },
  {
    name: "compatibility",
    line: "compatibility: Requires git",
    wantErr: "frontmatter missing `compatibility`",
  },
  {
    name: "description",
    line: "description: A demo skill for tests.",
    wantErr: "frontmatter missing `description`",
  },
  {
    name: "short-description",
    line: "  short-description: A demo skill.",
    wantErr: "frontmatter missing `metadata.short-description`",
  },
  {
    name: "title",
    line: "  title: Try a demo",
    wantErr: "frontmatter missing `metadata.title`",
  },
  {
    name: "goal",
    line: "  goal: keep-code-tidy",
    wantErr: "frontmatter missing `metadata.goal`",
  },
  {
    name: "audience",
    line: "  audience: developers, designers",
    wantErr: "frontmatter missing `metadata.audience`",
  },
]) {
  test(`flags skill missing portable frontmatter: ${testCase.name}`, (t) => {
    const root = buildFixture(t);
    writeDemoSkill(root, testCase.line, "");
    assertSomeError(validateFixture(root), testCase.wantErr);
  });
}

test("flags site goal outside the allowed set", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(root, "  goal: keep-code-tidy", "  goal: tidy\n");
  assertSomeError(
    validateFixture(root),
    "frontmatter `metadata.goal: tidy` is not one of",
  );
});

test("flags site audience outside the allowed set", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(
    root,
    "  audience: developers, designers",
    "  audience: developers, engineers\n",
  );
  assertSomeError(
    validateFixture(root),
    "frontmatter `metadata.audience` has `engineers`",
  );
});

for (const testCase of [
  { line: "  title: Try a demo", replacement: "  title: 404\n", key: "title" },
  {
    line: "  goal: keep-code-tidy",
    replacement: "  goal: true\n",
    key: "goal",
  },
  {
    line: "  audience: developers, designers",
    replacement: "  audience: 1\n",
    key: "audience",
  },
]) {
  test(`flags non-string site metadata: ${testCase.key}`, (t) => {
    const root = buildFixture(t);
    writeDemoSkill(root, testCase.line, testCase.replacement);
    assertSomeError(
      validateFixture(root),
      `frontmatter \`metadata.${testCase.key}\` must be a string`,
    );
  });
}

test("flags a site audience listed twice", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(
    root,
    "  audience: developers, designers",
    "  audience: developers, developers\n",
  );
  assertSomeError(
    validateFixture(root),
    "frontmatter `metadata.audience` lists `developers` twice",
  );
});

test("flags skill name not matching directory", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(root, "name: demo", "name: not-demo\n");
  assertSomeError(
    validateFixture(root),
    "frontmatter `name: not-demo` does not match directory name",
  );
});

test("flags skill without frontmatter block", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    "Read `rules/foo.md` before proceeding.\n",
  );
  assertSomeError(
    validateFixture(root),
    "SKILL.md has no YAML frontmatter block",
  );
});

// Other clients read frontmatter with a real YAML parser, so a block they
// would reject must fail here too.
test("flags frontmatter that is not valid YAML", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(
    root,
    "description: A demo skill for tests.",
    'description: "An unterminated string\n',
  );
  assertSomeError(validateFixture(root), "frontmatter is not valid YAML");
});

test("flags overlong compatibility", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(
    root,
    "compatibility: Requires git",
    `compatibility: ${"x".repeat(maxCompatibilityLen + 1)}\n`,
  );
  assertSomeError(
    validateFixture(root),
    "frontmatter `compatibility` is 501 characters",
  );
});

// Claude-only fields are ignored by other channels, so their absence must not
// fail validation.
test("allows skill without Claude-only fields", (t) => {
  const root = buildFixture(t);
  writeDemoSkill(root, "model: haiku", "");
  assertNoErrors(validateFixture(root));
});

test("flags referenced rule file that does not exist", (t) => {
  const root = buildFixture(t);
  rmSync(join(root, demoDir, "rules/foo.md"));
  assertSomeError(
    validateFixture(root),
    "references `rules/foo.md` which does not exist",
  );
});

test("passes when skill references existing references file", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\nSee \`references/python.md\` for the Python path.\n`,
  );
  writeTextFile(join(root, demoDir, "references/python.md"), "# Python\n");
  assertNoErrors(validateFixture(root));
});

test("passes when skill links a references file as Markdown", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\nSee [references/python.md](references/python.md).\n`,
  );
  writeTextFile(join(root, demoDir, "references/python.md"), "# Python\n");
  assertNoErrors(validateFixture(root));
});

test("flags Markdown link to a references file that does not exist", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\nSee [Python](references/python.md).\n`,
  );
  assertSomeError(
    validateFixture(root),
    "references `references/python.md` which does not exist",
  );
});

test("flags referenced references file that does not exist", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\nSee \`references/python.md\` for the Python path.\n`,
  );
  assertSomeError(
    validateFixture(root),
    "references `references/python.md` which does not exist",
  );
});

test("flags orphaned references file", (t) => {
  const root = buildFixture(t);
  writeTextFile(join(root, demoDir, "references/orphan.md"), "# Orphan\n");
  assertSomeError(
    validateFixture(root),
    "`references/orphan.md` is never referenced",
  );
});

test("ignores references placeholder templates", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    `${validSkill}\nLoad \`references/<lang>.md\` for the detected language.\n`,
  );
  // No references/ dir exists — a placeholder must not be treated as a real,
  // missing file.
  assertNoErrors(validateFixture(root));
});

const demoIntro =
  "You are a demo skill. Read `rules/foo.md` before proceeding.";

test("flags eager-load all-rules phrasing", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    validSkill.replace(
      demoIntro,
      "Read ALL rule files before proceeding — do not skip or ask:",
    ),
  );
  assertSomeError(
    validateFixture(root),
    demoDir,
    "instructs an unconditional read",
  );
});

// The false-positive boundary: the install and generate skills legitimately
// tell the agent to read each rule file, because they apply every one.
test("allows per-step rule references", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    validSkill.replace(
      demoIntro,
      "Read each rule file in `rules/` for detailed setup instructions.",
    ),
  );
  assertNoErrors(validateFixture(root));
});

// Hard-stop phrasing is sanctioned on its own — commit refuses to proceed on a
// secret-scanner hit — so it is only eager loading when a read instruction
// shares the line.
test("allows hard-stop phrasing without read instruction", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "SKILL.md"),
    validSkill.replace(
      demoIntro,
      "STOP if the scanner reports a leak. Do not skip or ask — the commit is refused.",
    ),
  );
  assertNoErrors(validateFixture(root));
});

test("flags skill file over line budget", (t) => {
  const root = buildFixture(t);
  const padding = "\nFiller prose line.".repeat(maxSkillLines);
  writeTextFile(join(root, demoDir, "SKILL.md"), `${validSkill}${padding}\n`);
  assertSomeError(validateFixture(root), demoDir, "SKILL.md is", "max 125");
});

test("allows skill file at line budget", (t) => {
  const root = buildFixture(t);
  let source = validSkill;
  while (countLines(source) < maxSkillLines) {
    source += "Filler prose line.\n";
  }
  assert.equal(countLines(source), maxSkillLines, "fixture setup");
  writeTextFile(join(root, demoDir, "SKILL.md"), source);
  assertNoErrors(validateFixture(root));
});

test("flags oversized rule file", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "rules/foo.md"),
    `# Foo\n${"Filler prose line.\n".repeat(maxRuleLines)}`,
  );
  assertSomeError(validateFixture(root), demoDir, "rules/foo.md is", "max 150");
});
