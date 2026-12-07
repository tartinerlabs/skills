import assert from "node:assert/strict";
import { test } from "vitest";
import {
  contentsText,
  illustrationHash,
  illustrationPathname,
  illustrationPrompt,
  illustrationStyle,
  illustrationTags,
  isIllustrationPathname,
  isStale,
  mainPushSha,
  manifestPathname,
  manifestPathnameFor,
  maxDrawsPerPush,
  modImagesHost,
  modImageViews,
  modsReadmeUrl,
  parseModImages,
  pushTouchesModsReadme,
  readIllustrationSubject,
  readModSlugs,
  staleModSlugs,
} from "./mod-images";

const entry = {
  url: "https://abc.public.blob.vercel-storage.com/mods/git-status-0123456789ab.webp",
  alt: "A young tree with branching limbs.",
  prompt: "A young tree.",
  model: "openai/gpt-image-2.6-flare",
  updatedAt: "2026-12-05T00:00:00.000Z",
};

const readme = [
  "# Mods",
  "",
  "## 🧰 Mods",
  "",
  "### 🌿 git-status",
  "",
  "<!-- illustration: a slender tree",
  "   with branches. -->",
  "",
  "Shows the branch above the prompt.",
  "",
  "### 📊 limit-watch",
  "",
  "Shows the usage limits.",
  "",
  "<!-- illustration: belongs to the next section only -->",
  "",
  "## 🚀 Install",
  "",
  "<!-- illustration: not under any mod -->",
].join("\n");

test("parseModImages keeps well-formed entries and drops the rest", () => {
  assert.deepEqual(
    parseModImages({
      "git-status": entry,
      "no-alt": { ...entry, alt: "" },
      "plain-http": { ...entry, url: "http://example.com/a.webp" },
      "missing-model": { ...entry, model: undefined },
      "bad slug!": entry,
      empty: null,
      text: "nope",
    }),
    { "git-status": entry },
  );
});

test("parseModImages gives nothing for a non-object", () => {
  assert.deepEqual(parseModImages(null), {});
  assert.deepEqual(parseModImages("manifest"), {});
  assert.deepEqual(parseModImages(42), {});
  assert.deepEqual(parseModImages([entry]), {});
});

test("modImagesHost is the public store's address, or nothing without a store", () => {
  assert.equal(
    modImagesHost("store_AbC123"),
    "abc123.public.blob.vercel-storage.com",
  );
  assert.equal(
    modImagesHost("abc123"),
    "abc123.public.blob.vercel-storage.com",
  );
  assert.equal(modImagesHost(undefined), null);
  assert.equal(modImagesHost("not a store"), null);
});

test("modImageViews keeps url and alt of the store's own mod images only", () => {
  const host = "abc.public.blob.vercel-storage.com";
  assert.deepEqual(modImageViews(undefined, host), {});
  assert.deepEqual(modImageViews([], host), {});
  assert.deepEqual(
    modImageViews(
      {
        "git-status": entry,
        "no-url": { alt: "x" },
        "other-store": {
          ...entry,
          url: "https://xyz.public.blob.vercel-storage.com/mods/a-0123456789ab.webp",
        },
        "other-folder": { ...entry, url: `https://${host}/drafts/a.webp` },
        "with-query": { ...entry, url: `${entry.url}?v=2` },
      },
      host,
    ),
    { "git-status": { url: entry.url, alt: entry.alt } },
  );
});

test("modImageViews keeps a kind's images under its own folder only", () => {
  const host = "abc.public.blob.vercel-storage.com";
  const skill = {
    ...entry,
    url: `https://${host}/skills/commit-0123456789ab.webp`,
  };
  const manifest = { commit: skill, "git-status": entry };
  assert.deepEqual(modImageViews(manifest, host, "skills"), {
    commit: { url: skill.url, alt: skill.alt },
  });
  assert.deepEqual(modImageViews(manifest, host, "plugins"), {});
  assert.deepEqual(Object.keys(modImageViews(manifest, host)), ["git-status"]);
});

test("each kind has its own folder, manifest and colon-separated tag", () => {
  assert.equal(manifestPathname, "mods/manifest.json");
  assert.equal(manifestPathnameFor("skills"), "skills/manifest.json");
  assert.equal(manifestPathnameFor("plugins"), "plugins/manifest.json");
  assert.deepEqual(illustrationTags, {
    mods: "mod:images",
    skills: "skill:images",
    plugins: "plugin:images",
  });
  assert.equal(
    illustrationPathname("commit", "0123456789ab"),
    "mods/commit-0123456789ab.webp",
  );
  assert.equal(
    illustrationPathname("commit", "0123456789ab", "skills"),
    "skills/commit-0123456789ab.webp",
  );
  assert.ok(
    isIllustrationPathname(
      "workflow",
      "plugins/workflow-0123456789ab.webp",
      "plugins",
    ),
  );
  assert.ok(
    !isIllustrationPathname(
      "workflow",
      "mods/workflow-0123456789ab.webp",
      "plugins",
    ),
  );
});

test("illustrationHash is twelve stable hex characters that follow the prompt", () => {
  const hash = illustrationHash("a tree");
  assert.match(hash, /^[0-9a-f]{12}$/);
  assert.equal(illustrationHash("a tree"), hash);
  assert.notEqual(illustrationHash("a bush"), hash);
});

test("illustrationPrompt adds the subject and any feedback to the style", () => {
  assert.equal(
    illustrationPrompt("  a tree  "),
    `${illustrationStyle} Subject: a tree`,
  );
  assert.equal(
    illustrationPrompt("a tree", "  Make it smaller. "),
    `${illustrationStyle} Subject: a tree Make it smaller.`,
  );
  assert.equal(
    illustrationPrompt("a tree", "   "),
    `${illustrationStyle} Subject: a tree`,
  );
});

test("isIllustrationPathname accepts only the slug's hashed WebP under mods/", () => {
  assert.ok(
    isIllustrationPathname("git-status", "mods/git-status-0123456789ab.webp"),
  );
  assert.ok(
    !isIllustrationPathname("git-status", "mods/limit-watch-0123456789ab.webp"),
  );
  assert.ok(
    !isIllustrationPathname("git-status", "mods/git-status-0123456789ab.png"),
  );
  assert.ok(!isIllustrationPathname("git-status", "mods/git-status-0123.webp"));
  assert.ok(
    !isIllustrationPathname("git-status", "other/git-status-0123456789ab.webp"),
  );
  assert.ok(!isIllustrationPathname("git-status", "mods/manifest.json"));
});

test("readIllustrationSubject reads the comment in the mod's own section", () => {
  assert.equal(
    readIllustrationSubject(readme, "git-status"),
    "a slender tree with branches.",
  );
  assert.equal(
    readIllustrationSubject(readme, "limit-watch"),
    "belongs to the next section only",
  );
  assert.equal(readIllustrationSubject(readme, "unknown"), null);
  assert.equal(
    readIllustrationSubject(
      "### 🌿 git-status\n\nNo comment here.\n\n### 📊 limit-watch\n\n<!-- illustration: gauges -->",
      "git-status",
    ),
    null,
  );
});

test("readModSlugs lists each mod heading in order", () => {
  assert.deepEqual(readModSlugs(readme), ["git-status", "limit-watch"]);
});

test("modsReadmeUrl reads the README at main or a given commit", () => {
  assert.equal(
    modsReadmeUrl(),
    "https://raw.githubusercontent.com/tartinerlabs/skills/main/mods/README.md",
  );
  const sha = "0123456789abcdef0123456789abcdef01234567";
  assert.equal(
    modsReadmeUrl(sha),
    `https://raw.githubusercontent.com/tartinerlabs/skills/${sha}/mods/README.md`,
  );
  assert.throws(() => modsReadmeUrl("../other"));
  assert.throws(() => modsReadmeUrl("main?x=1"));
  assert.throws(() => modsReadmeUrl(""));
});

test("parseModImages keeps a subject when there is one", () => {
  assert.deepEqual(
    parseModImages({
      "git-status": { ...entry, subject: "a tree" },
      "limit-watch": { ...entry, subject: "" },
      legacy: entry,
    }),
    {
      "git-status": { ...entry, subject: "a tree" },
      "limit-watch": entry,
      legacy: entry,
    },
  );
});

test("isStale is true without a picture or with one from another subject", () => {
  assert.ok(isStale(undefined, "a tree"));
  assert.ok(!isStale({ ...entry, subject: "a tree" }, "a tree"));
  assert.ok(!isStale({ ...entry, subject: "a  tree\n" }, " a tree"));
  assert.ok(isStale({ ...entry, subject: "a tree" }, "a bush"));
});

test("isStale judges entries without a subject by their prompt", () => {
  const legacy = { ...entry, prompt: illustrationPrompt("a tree") };
  assert.ok(!isStale(legacy, "a tree"));
  assert.ok(
    !isStale(
      { ...entry, prompt: illustrationPrompt("a tree", "Make it smaller.") },
      "a tree",
    ),
  );
  assert.ok(isStale(legacy, "a bush"));
  assert.ok(isStale(legacy, "a tree with roots"));
  assert.ok(
    !isStale(
      { ...entry, prompt: "An older house style. Subject: a tree" },
      "a tree",
    ),
  );
});

test("staleModSlugs lists mods with a subject and a missing or stale picture", () => {
  const subject = "a slender tree with branches.";
  assert.deepEqual(staleModSlugs(readme, {}), ["git-status", "limit-watch"]);
  assert.deepEqual(
    staleModSlugs(readme, {
      "git-status": { ...entry, subject },
      "limit-watch": { ...entry, subject: "gauges" },
    }),
    ["limit-watch"],
  );
  assert.deepEqual(
    staleModSlugs("### 🌿 git-status\n\nNo comment here.", {}),
    [],
  );
});

test("staleModSlugs with main leaves out subjects main no longer has", () => {
  const onMain = readme.replace(
    /illustration: a slender tree[^>]*-->/,
    "illustration: an oak -->",
  );
  assert.notEqual(onMain, readme);
  assert.deepEqual(staleModSlugs(readme, {}, readme), [
    "git-status",
    "limit-watch",
  ]);
  assert.deepEqual(staleModSlugs(readme, {}, onMain), ["limit-watch"]);
  assert.deepEqual(staleModSlugs(readme, {}, ""), []);
});

test("contentsText decodes a GitHub contents answer", () => {
  assert.equal(
    contentsText({
      encoding: "base64",
      content: Buffer.from("# Mods\n").toString("base64"),
    }),
    "# Mods\n",
  );
  assert.equal(contentsText(null), null);
  assert.equal(contentsText({ encoding: "none", content: "" }), null);
});

test("maxDrawsPerPush is three", () => {
  assert.equal(maxDrawsPerPush, 3);
});

test("pushTouchesModsReadme matches pushes to main that may change the README", () => {
  const after = "0123456789abcdef0123456789abcdef01234567";
  const commit = (paths: string[]) => ({
    added: [],
    removed: [],
    modified: paths,
  });
  const push = {
    ref: "refs/heads/main",
    after,
    deleted: false,
    commits: [commit(["README.md"]), commit(["mods/README.md"])],
  };
  assert.deepEqual(pushTouchesModsReadme(push), { sha: after });
  assert.deepEqual(
    pushTouchesModsReadme({
      ...push,
      commits: [{ added: ["mods/README.md"], removed: [], modified: [] }],
    }),
    { sha: after },
  );
  assert.equal(
    pushTouchesModsReadme({ ...push, ref: "refs/heads/feature" }),
    null,
  );
  assert.equal(pushTouchesModsReadme({ ...push, deleted: true }), null);
  assert.equal(
    pushTouchesModsReadme({ ...push, commits: [commit(["README.md"])] }),
    null,
  );
  assert.equal(pushTouchesModsReadme({ ...push, after: "abc" }), null);
  assert.equal(
    pushTouchesModsReadme({
      ...push,
      commits: Array.from({ length: 25 }, () => commit(["README.md"])),
    }),
    null,
  );
  assert.equal(
    pushTouchesModsReadme({
      ...push,
      commits: [{ added: [], removed: ["mods/README.md"], modified: [] }],
    }),
    null,
  );
  assert.deepEqual(
    pushTouchesModsReadme({
      ...push,
      commits: [commit(["README.md"]), { id: after }],
    }),
    { sha: after },
  );
});

test("pushTouchesModsReadme gives null for anything that is not a push", () => {
  assert.equal(pushTouchesModsReadme(null), null);
  assert.equal(pushTouchesModsReadme(undefined), null);
  assert.equal(pushTouchesModsReadme("push"), null);
  assert.equal(pushTouchesModsReadme([]), null);
  assert.equal(pushTouchesModsReadme({ ref: 42, after: {} }), null);
  assert.deepEqual(
    pushTouchesModsReadme({
      ref: "refs/heads/main",
      after: "0123456789abcdef0123456789abcdef01234567",
      commits: [{ added: "mods/README.md", modified: null }, 7],
    }),
    { sha: "0123456789abcdef0123456789abcdef01234567" },
  );
});

test("mainPushSha gives the commit a push left main at", () => {
  const after = "0123456789abcdef0123456789abcdef01234567";
  const push = { ref: "refs/heads/main", after, deleted: false, commits: [] };
  assert.equal(mainPushSha(push), after);
  assert.equal(mainPushSha({ ref: "refs/heads/main", after }), after);
  for (const payload of [
    null,
    "push",
    [],
    { ...push, ref: "refs/heads/feature" },
    { ...push, ref: "refs/tags/v1.0.0" },
    { ...push, deleted: true },
    { ...push, after: "0123456" },
    { ...push, after: after.toUpperCase() },
    { ...push, after: undefined },
  ]) {
    assert.equal(mainPushSha(payload), null, JSON.stringify(payload));
  }
});
