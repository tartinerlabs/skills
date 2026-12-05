import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import {
  agentPluginManifest,
  agentPluginSchema,
  type Collection,
  countLines,
  marketplaces,
  maxCompatibilityLen,
  maxRuleLines,
  maxSkillLines,
  pluginManifests,
  validate,
} from "./main.ts";

const version = "1.0.0";

const demoDir = "plugins/workflow/skills/demo";

const added = "2026-01-01";

// The fixture ships a single skill (`demo`) in one collection plugin, standing
// in for the real collections table.
const fixtureCollections: Collection[] = [
  { name: "workflow", skills: [{ name: "demo", added }] },
];

// Every fixture-backed validate call swaps the real collections table for the
// fixture's one-collection stand-in.
function validateFixture(root: string): string[] {
  return validate(root, fixtureCollections);
}

const validSkill = [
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

function writeJSONFile(path: string, value: unknown): void {
  writeTextFile(path, JSON.stringify(value, null, 2));
}

function writeTextFile(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

// Build a minimal but fully valid repo so each test can mutate one thing.
function buildFixture(t: TestContext): string {
  const root = mkdtempSync(join(tmpdir(), "validate-skills-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  writeJSONFile(join(root, ".release-please-manifest.json"), { ".": version });

  writeTextFile(join(root, demoDir, "SKILL.md"), validSkill);
  writeTextFile(join(root, demoDir, "rules/foo.md"), "# Foo\n");

  mkdirSync(join(root, "xcode-skills/sample"), { recursive: true });

  for (const manifest of pluginManifests) {
    const name = manifest.split("/")[1];
    const fields: Record<string, string> = { name, version };
    if (manifest === agentPluginManifest(name)) {
      fields.$schema = agentPluginSchema;
    }
    writeJSONFile(join(root, manifest), fields);
  }
  for (const marketplace of marketplaces) {
    writeJSONFile(join(root, marketplace), {
      name: "tartinerlabs",
      plugins: [],
    });
  }

  symlinkSync("../../xcode-skills", join(root, "plugins/xcode-skills/skills"));

  return root;
}

function assertNoErrors(errors: string[]): void {
  assert.equal(
    errors.length,
    0,
    `expected no errors, got:\n${errors.join("\n")}`,
  );
}

// assertSomeError fails unless at least one error contains every substring.
function assertSomeError(errors: string[], ...substrings: string[]): void {
  const matched = errors.some((error) =>
    substrings.every((substring) => error.includes(substring)),
  );
  assert.ok(
    matched,
    `no error matching ${JSON.stringify(substrings)} in:\n${errors.join("\n")}`,
  );
}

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

test("flags broken wrapper symlink", (t) => {
  const root = buildFixture(t);
  rmSync(join(root, "plugins/xcode-skills/skills"));
  symlinkSync(
    "../../does-not-exist",
    join(root, "plugins/xcode-skills/skills"),
  );
  assertSomeError(validateFixture(root), "plugins/xcode-skills/skills");
});

test("flags wrapper symlink with wrong target", (t) => {
  const root = buildFixture(t);
  // Point at a valid, existing directory so only the target comparison can
  // catch the swap.
  rmSync(join(root, "plugins/xcode-skills/skills"));
  symlinkSync("../workflow/skills", join(root, "plugins/xcode-skills/skills"));
  assertSomeError(
    validateFixture(root),
    "plugins/xcode-skills/skills",
    "expected `../../xcode-skills`",
  );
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

test("flags action using mutable tag", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "rules/foo.md"),
    "# Foo\n\n```yaml\n- uses: actions/checkout@v7\n```\n",
  );
  assertSomeError(
    validateFixture(root),
    `${demoDir}/rules/foo.md:4`,
    "full 40-character commit SHA",
  );
});

test("flags pinned action without ref comment", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "rules/foo.md"),
    "# Foo\n\n```yaml\n- uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0\n```\n",
  );
  assertSomeError(
    validateFixture(root),
    `${demoDir}/rules/foo.md:4`,
    "version or source-ref comment",
  );
});

test("accepts pinned actions and full-SHA placeholders", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, demoDir, "rules/foo.md"),
    [
      "# Foo",
      "",
      "```yaml",
      "- uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0  # v7.0.0",
      "```",
      "",
      "Use `- uses: owner/action@<full-SHA>  # vX.Y.Z` for other actions.",
      "",
    ].join("\n"),
  );
  assertNoErrors(validateFixture(root));
});

test("allows mutable refs only in action-pinning Incorrect section", (t) => {
  const root = buildFixture(t);
  const githubActionsSkill = validSkill
    .replaceAll("demo", "github-actions")
    .replaceAll("rules/foo.md", "rules/action-pinning.md");
  writeTextFile(
    join(root, "plugins/workflow/skills/github-actions/SKILL.md"),
    githubActionsSkill,
  );
  writeTextFile(
    join(
      root,
      "plugins/workflow/skills/github-actions/rules/action-pinning.md",
    ),
    [
      "# Action Pinning",
      "",
      "### Incorrect",
      "",
      "- uses: actions/checkout@v7",
      "",
      "### Correct",
      "",
      "- uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0  # v7.0.0",
      "",
    ].join("\n"),
  );
  const errors = validate(root, [
    {
      name: "workflow",
      skills: [
        { name: "demo", added },
        { name: "github-actions", added },
      ],
    },
  ]);
  assertNoErrors(errors);
});

test("scans YAML workflow files for mutable action refs", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, ".github/workflows/ci.yaml"),
    "steps:\n  - uses: actions/checkout@v7\n",
  );
  assertSomeError(
    validateFixture(root),
    ".github/workflows/ci.yaml:2",
    "full 40-character commit SHA",
  );
});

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
function addSecondSkill(root: string, name: string, body: string): void {
  writeTextFile(
    join(root, "plugins/workflow/skills", name, "SKILL.md"),
    secondSkill(name, body),
  );
  writeTextFile(
    join(root, "plugins/workflow/skills", name, "rules/bar.md"),
    "# Bar\n",
  );
}

function twoSkillCollections(name: string): Collection[] {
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

// The content budgets are scoped to collection skills; the generated
// xcode-skills/ export carries much larger Apple-authored files and must never
// be measured.
test("ignores content budgets in Xcode export", (t) => {
  const root = buildFixture(t);
  writeTextFile(
    join(root, "xcode-skills/sample/SKILL.md"),
    `# Sample\n${"Filler prose line.\n".repeat(maxSkillLines * 3)}`,
  );
  assertNoErrors(validateFixture(root));
});
