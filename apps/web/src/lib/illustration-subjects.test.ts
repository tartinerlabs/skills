import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import {
  contentsPathOnMain,
  fetchSubject,
  isItemPath,
  modsReadmePath,
  rawGitHubUrl,
  readPluginSubject,
  readSkillSubject,
  subjectFileFor,
  subjectFilesInPush,
  subjectIn,
} from "./illustration-subjects";

const repoRoot = join(process.cwd(), "..", "..");

const sha = "0123456789abcdef0123456789abcdef01234567";

test("subjectFileFor knows skill and plugin subject files by path", () => {
  assert.deepEqual(subjectFileFor("plugins/workflow/skills/commit/SKILL.md"), {
    kind: "skills",
    slug: "commit",
  });
  assert.deepEqual(
    subjectFileFor("plugins/workflow/.claude-plugin/plugin.json"),
    {
      kind: "plugins",
      slug: "workflow",
    },
  );
  // A new skill is recognised before the catalog lists it.
  assert.deepEqual(subjectFileFor("plugins/design/skills/brand-new/SKILL.md"), {
    kind: "skills",
    slug: "brand-new",
  });
});

test("subjectFileFor rejects Xcode Skills, nested paths and bad slugs", () => {
  for (const path of [
    "plugins/xcode-skills/.claude-plugin/plugin.json",
    "plugins/xcode-skills/skills/swiftui/SKILL.md",
    "xcode-skills/swiftui/SKILL.md",
    "README.md",
    "mods/README.md",
    "plugins/README.md",
    "plugins/workflow/README.md",
    "plugins/workflow/plugin.json",
    "plugins/workflow/.codex-plugin/plugin.json",
    "plugins/workflow/.claude-plugin/marketplace.json",
    "plugins/workflow/skills/commit/rules/SKILL.md",
    "plugins/workflow/skills/commit/README.md",
    "plugins/workflow/docs/README.md",
    "plugins/workflow/skills/SKILL.md",
    "plugins/Workflow/.claude-plugin/plugin.json",
    "plugins/workflow/skills/Commit/SKILL.md",
    "plugins/workflow/skills/../SKILL.md",
    "plugins/workflow/skills/commit/skill.md",
    "/plugins/workflow/.claude-plugin/plugin.json",
    "",
  ]) {
    assert.equal(subjectFileFor(path), null, path);
  }
});

test("subjectFilesInPush lists added and modified subject files once", () => {
  const payload = {
    ref: "refs/heads/main",
    after: sha,
    commits: [
      {
        added: [
          "plugins/design/skills/brand-new/SKILL.md",
          "README.md",
          "plugins/quality/README.md",
        ],
        modified: ["plugins/workflow/.claude-plugin/plugin.json"],
        removed: ["plugins/quality/skills/refactor/SKILL.md"],
      },
      {
        added: [],
        modified: [
          "plugins/workflow/.claude-plugin/plugin.json",
          "plugins/xcode-skills/.claude-plugin/plugin.json",
          42,
        ],
        removed: ["plugins/security/.claude-plugin/plugin.json"],
      },
      null,
      "not a commit",
    ],
    head_commit: {
      added: [],
      modified: [
        "plugins/workflow/skills/commit/SKILL.md",
        "plugins/workflow/.claude-plugin/plugin.json",
      ],
      removed: [],
    },
  };
  assert.deepEqual(subjectFilesInPush(payload), [
    {
      kind: "skills",
      slug: "brand-new",
      path: "plugins/design/skills/brand-new/SKILL.md",
    },
    {
      kind: "plugins",
      slug: "workflow",
      path: "plugins/workflow/.claude-plugin/plugin.json",
    },
    {
      kind: "skills",
      slug: "commit",
      path: "plugins/workflow/skills/commit/SKILL.md",
    },
  ]);
});

test("subjectFilesInPush keeps only each file's final state", () => {
  const payload = {
    commits: [
      {
        added: [],
        modified: [
          "plugins/design/skills/apple-featuring/SKILL.md",
          "plugins/quality/skills/refactor/SKILL.md",
        ],
        removed: [],
      },
      {
        added: ["plugins/app-store/skills/apple-featuring/SKILL.md"],
        modified: [],
        removed: [
          "plugins/design/skills/apple-featuring/SKILL.md",
          "plugins/quality/skills/refactor/SKILL.md",
        ],
      },
    ],
  };
  assert.deepEqual(subjectFilesInPush(payload), [
    {
      kind: "skills",
      slug: "apple-featuring",
      path: "plugins/app-store/skills/apple-featuring/SKILL.md",
    },
  ]);
});

test("subjectFilesInPush counts any file in a skill's folder as the skill", () => {
  const payload = {
    commits: [
      {
        added: ["plugins/workflow/skills/commit/rules/new-check.md"],
        modified: [
          "plugins/quality/skills/i18n/references/python.md",
          "plugins/quality/skills/i18n/SKILL.md",
          "plugins/xcode-skills/skills/swiftui/rules/x.md",
          "plugins/workflow/skills/Commit/rules/x.md",
          "plugins/workflow/skills/commit",
          "plugins/workflow/docs/notes.md",
        ],
        removed: [],
      },
      {
        added: [],
        modified: [],
        // Removing a rule leaves the skill; only its SKILL.md drops it.
        removed: [
          "plugins/workflow/skills/commit/rules/old-check.md",
          "plugins/quality/skills/i18n/SKILL.md",
        ],
      },
    ],
  };
  assert.deepEqual(subjectFilesInPush(payload), [
    {
      kind: "skills",
      slug: "commit",
      path: "plugins/workflow/skills/commit/SKILL.md",
    },
  ]);
});

test("subjectFilesInPush gives nothing for garbage", () => {
  for (const payload of [
    undefined,
    null,
    "push",
    42,
    [],
    {},
    { commits: "many" },
    { commits: [{ added: "plugins/workflow/.claude-plugin/plugin.json" }] },
    { head_commit: null },
  ]) {
    assert.deepEqual(subjectFilesInPush(payload), []);
  }
});

const skillMd = [
  "---",
  "name: commit",
  "metadata:",
  "  title: Make clean commits",
  "  illustration: a sealed   envelope",
  "    in a cabinet.",
  "---",
  "",
  "# Body",
].join("\n");

test("readSkillSubject reads metadata.illustration, whitespace collapsed", () => {
  assert.equal(readSkillSubject(skillMd), "a sealed envelope in a cabinet.");
  assert.equal(
    readSkillSubject(skillMd.replace(/\n/g, "\r\n")),
    "a sealed envelope in a cabinet.",
  );
});

test("readSkillSubject gives null for anything malformed", () => {
  for (const text of [
    "",
    "# No frontmatter\n\nillustration: nope",
    "---\nname: commit\nmetadata:\n  illustration: unterminated",
    "---\nname: [unclosed\n---\n",
    "---\n- a\n- list\n---\n",
    "---\nname: commit\n---\n",
    "---\nmetadata: text\n---\n",
    "---\nmetadata:\n  illustration: 42\n---\n",
    "---\nmetadata:\n  illustration: ['a']\n---\n",
    "---\nmetadata:\n  illustration: '   '\n---\n",
    " ---\nmetadata:\n  illustration: indented fence\n---\n",
  ]) {
    assert.equal(readSkillSubject(text), null, text);
  }
});

test("every collection skill has a subject in its SKILL.md", () => {
  for (const collection of collections) {
    for (const skill of collection.skills) {
      const text = readFileSync(
        join(
          repoRoot,
          "plugins",
          collection.name,
          "skills",
          skill.name,
          "SKILL.md",
        ),
        "utf8",
      );
      const subject = readSkillSubject(text);
      assert.ok(
        subject?.includes("cobalt accent"),
        `${collection.name}/${skill.name}: ${subject}`,
      );
    }
  }
});

const manifest = JSON.stringify(
  {
    name: "workflow",
    keywords: ["git"],
    metadata: { illustration: "a winding road\n   through  gates." },
  },
  null,
  2,
);

test("readPluginSubject reads metadata.illustration, whitespace collapsed", () => {
  assert.equal(readPluginSubject(manifest), "a winding road through gates.");
});

test("readPluginSubject gives null for anything malformed", () => {
  for (const text of [
    "",
    "# workflow\n\n<!-- illustration: a README comment -->",
    '{ "name": "workflow"',
    "[]",
    "null",
    '"a string"',
    '{ "name": "workflow" }',
    '{ "metadata": "text" }',
    '{ "metadata": null }',
    '{ "metadata": { "illustration": 42 } }',
    '{ "metadata": { "illustration": ["a"] } }',
    '{ "metadata": { "illustration": "   " } }',
    '{ "illustration": "not under metadata" }',
  ]) {
    assert.equal(readPluginSubject(text), null, text);
  }
});

test("rawGitHubUrl builds the URL for a SHA or a simple branch", () => {
  assert.equal(
    rawGitHubUrl(sha, "plugins/workflow/.claude-plugin/plugin.json"),
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/plugins/workflow/.claude-plugin/plugin.json`,
  );
  assert.equal(
    rawGitHubUrl("main", "plugins/workflow/skills/commit/SKILL.md"),
    "https://raw.githubusercontent.com/tartinerlabs/skills/main/plugins/workflow/skills/commit/SKILL.md",
  );
  assert.equal(
    rawGitHubUrl(
      "claude/new-skill",
      "plugins/workflow/.claude-plugin/plugin.json",
    ),
    "https://raw.githubusercontent.com/tartinerlabs/skills/claude/new-skill/plugins/workflow/.claude-plugin/plugin.json",
  );
});

test("rawGitHubUrl rejects odd refs and non-subject paths", () => {
  for (const ref of ["", "..", "main/../evil", "/main", "main/", "a b", "?x"]) {
    assert.throws(
      () => rawGitHubUrl(ref, "plugins/workflow/.claude-plugin/plugin.json"),
      /Not a commit SHA or branch name/,
      ref,
    );
  }
  assert.throws(() => rawGitHubUrl(sha, "../secrets"));
  assert.throws(() =>
    rawGitHubUrl(sha, "plugins/xcode-skills/.claude-plugin/plugin.json"),
  );
});

function fakeFetch(status: number, body = "") {
  const urls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    urls.push(String(input));
    assert.ok(init?.signal instanceof AbortSignal);
    return new Response(status === 404 ? "Not Found" : body, { status });
  }) as typeof fetch;
  return { fetcher, urls };
}

test("fetchSubject reads a skill subject at the ref", async () => {
  const { fetcher, urls } = fakeFetch(200, skillMd);
  const file = {
    kind: "skills" as const,
    slug: "commit",
    path: "plugins/workflow/skills/commit/SKILL.md",
  };
  assert.deepEqual(await fetchSubject(sha, file, fetcher), {
    kind: "skills",
    slug: "commit",
    subject: "a sealed envelope in a cabinet.",
  });
  assert.deepEqual(urls, [
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/plugins/workflow/skills/commit/SKILL.md`,
  ]);
});

test("fetchSubject reads a plugin subject, and null for a missing file", async () => {
  const file = {
    kind: "plugins" as const,
    slug: "workflow",
    path: "plugins/workflow/.claude-plugin/plugin.json",
  };
  assert.deepEqual(
    await fetchSubject(sha, file, fakeFetch(200, manifest).fetcher),
    {
      kind: "plugins",
      slug: "workflow",
      subject: "a winding road through gates.",
    },
  );
  assert.deepEqual(await fetchSubject(sha, file, fakeFetch(404).fetcher), {
    kind: "plugins",
    slug: "workflow",
    subject: null,
  });
});

test("fetchSubject throws on other failures so the step retries", async () => {
  const file = {
    kind: "plugins" as const,
    slug: "workflow",
    path: "plugins/workflow/.claude-plugin/plugin.json",
  };
  await assert.rejects(fetchSubject(sha, file, fakeFetch(500).fetcher), /500/);
});

const modsReadme = [
  "# Mods",
  "",
  "### 🌿 git-status",
  "",
  "<!-- illustration: a slender tree. -->",
  "",
  "## Install",
].join("\n");

test("subjectIn reads each kind's subject from its file", () => {
  assert.equal(
    subjectIn(
      { kind: "mods", slug: "git-status", path: modsReadmePath },
      modsReadme,
    ),
    "a slender tree.",
  );
  assert.equal(
    subjectIn(
      { kind: "mods", slug: "limit-watch", path: modsReadmePath },
      modsReadme,
    ),
    null,
  );
  assert.equal(
    subjectIn(
      {
        kind: "skills",
        slug: "commit",
        path: "plugins/workflow/skills/commit/SKILL.md",
      },
      skillMd,
    ),
    "a sealed envelope in a cabinet.",
  );
  assert.equal(
    subjectIn(
      {
        kind: "plugins",
        slug: "workflow",
        path: "plugins/workflow/.claude-plugin/plugin.json",
      },
      manifest,
    ),
    "a winding road through gates.",
  );
});

test("isItemPath accepts only the file that holds the item's subject", () => {
  assert.ok(
    isItemPath({ kind: "mods", slug: "git-status", path: modsReadmePath }),
  );
  assert.ok(
    isItemPath({
      kind: "skills",
      slug: "commit",
      path: "plugins/workflow/skills/commit/SKILL.md",
    }),
  );
  assert.ok(
    isItemPath({
      kind: "plugins",
      slug: "workflow",
      path: "plugins/workflow/.claude-plugin/plugin.json",
    }),
  );
  for (const item of [
    { kind: "mods" as const, slug: "git-status", path: "README.md" },
    { kind: "mods" as const, slug: "../evil", path: modsReadmePath },
    { kind: "mods" as const, slug: "", path: modsReadmePath },
    {
      kind: "skills" as const,
      slug: "other",
      path: "plugins/workflow/skills/commit/SKILL.md",
    },
    {
      kind: "skills" as const,
      slug: "workflow",
      path: "plugins/workflow/.claude-plugin/plugin.json",
    },
    {
      kind: "plugins" as const,
      slug: "commit",
      path: "plugins/workflow/skills/commit/SKILL.md",
    },
    {
      kind: "plugins" as const,
      slug: "xcode-skills",
      path: "plugins/xcode-skills/.claude-plugin/plugin.json",
    },
    { kind: "plugins" as const, slug: "workflow", path: modsReadmePath },
  ]) {
    assert.equal(isItemPath(item), false, JSON.stringify(item));
  }
});

test("contentsPathOnMain gives the API path of a subject file on main", () => {
  assert.equal(
    contentsPathOnMain(modsReadmePath),
    "/contents/mods/README.md?ref=main",
  );
  assert.equal(
    contentsPathOnMain("plugins/workflow/skills/commit/SKILL.md"),
    "/contents/plugins/workflow/skills/commit/SKILL.md?ref=main",
  );
  assert.equal(
    contentsPathOnMain("plugins/workflow/.claude-plugin/plugin.json"),
    "/contents/plugins/workflow/.claude-plugin/plugin.json?ref=main",
  );
  for (const path of [
    "README.md",
    "../secrets",
    "plugins/xcode-skills/.claude-plugin/plugin.json",
    "plugins/workflow/.claude-plugin/plugin.json?ref=evil",
  ]) {
    assert.throws(() => contentsPathOnMain(path), /Not a subject file/, path);
  }
});

test("rawGitHubUrl and fetchSubject read the mods README", async () => {
  assert.equal(
    rawGitHubUrl(sha, modsReadmePath),
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/mods/README.md`,
  );
  const item = {
    kind: "mods" as const,
    slug: "git-status",
    path: modsReadmePath,
  };
  const { fetcher, urls } = fakeFetch(200, modsReadme);
  assert.deepEqual(await fetchSubject(sha, item, fetcher), {
    kind: "mods",
    slug: "git-status",
    subject: "a slender tree.",
  });
  assert.deepEqual(urls, [
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/mods/README.md`,
  ]);
  assert.deepEqual(await fetchSubject(sha, item, fakeFetch(404).fetcher), {
    kind: "mods",
    slug: "git-status",
    subject: null,
  });
});
