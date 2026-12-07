import { join } from "node:path";
import { test } from "node:test";
import {
  added,
  assertNoErrors,
  assertSomeError,
  buildFixture,
  demoDir,
  listSkills,
  validateFixture,
  validSkill,
  writeTextFile,
} from "./fixture.ts";
import { validate } from "./main.ts";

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
  listSkills(root, ["demo", "github-actions"]);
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
