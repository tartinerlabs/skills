import assert from "node:assert/strict";
import { test } from "vitest";
import {
  illustrationHash,
  illustrationPathname,
  illustrationPrompt,
  illustrationStyle,
  illustrationTags,
  isIllustrationPathname,
  manifestPathname,
  manifestPathnameFor,
  modImagesHost,
  modImageViews,
  parseModImages,
  readIllustrationSubject,
  readModSlugs,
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
