import assert from "node:assert/strict";
import { test } from "vitest";
import {
  illustrationHash,
  illustrationPrompt,
  illustrationStyle,
  isIllustrationPathname,
  parseModImages,
  readIllustrationSubject,
  readModImageViews,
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

test("readModImageViews reads only url and alt, and nothing from bad input", () => {
  assert.deepEqual(readModImageViews(undefined), {});
  assert.deepEqual(readModImageViews(""), {});
  assert.deepEqual(readModImageViews("{not json"), {});
  assert.deepEqual(readModImageViews("[]"), {});
  assert.deepEqual(
    readModImageViews(
      JSON.stringify({
        "git-status": entry,
        "no-url": { alt: "x" },
        "plain-http": { url: "http://example.com/a.webp", alt: "x" },
      }),
    ),
    { "git-status": { url: entry.url, alt: entry.alt } },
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
