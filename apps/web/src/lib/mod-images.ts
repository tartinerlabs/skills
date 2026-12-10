// The illustrations of mods, skills and plugins: what the illustrate
// workflow draws and publishes, and what the site shows. The workflow's steps
// (src/workflows/illustrate) and the site both import this file, so it
// stays free of Next.js and server-only imports.

import { createHash } from "node:crypto";

// The image model, through AI Gateway.
export const illustrationModel = "openai/gpt-image-2.6-flare";

export const illustrationSize = "1248x832";

// The look every illustration shares. Each adds its own subject: a mod in an
// `<!-- illustration: … -->` comment under its heading in mods/README.md, a
// skill in its SKILL.md's `metadata.illustration`, and a plugin in its
// .claude-plugin/plugin.json's `metadata.illustration`.
export const illustrationStyle =
  "Flat editorial illustration of a small scene, wide 3:2 landscape composition. The main object is large and whole, " +
  "filling much of the frame. " +
  "Pale cool blue-grey background (#EEF2F7). Bold, mostly solid shapes in deep navy ink (#1B2333) rather than " +
  "thin outlines, set in a simple setting such as a desk, a shelf or the ground, drawn as solid navy shapes, which may " +
  "run off the edge of the frame. Add a supporting object only when it fits the subject, and draw it in navy. " +
  "Cobalt blue (#3D5AFE) marks only the key idea the subject names and may repeat on a few shapes that are part of it; " +
  "everything else is navy or the background colour. People are plain featureless navy silhouettes. " +
  "Use only navy, cobalt and the background colour: no skin tones, no cream or white fills, no other colours. " +
  "Subtle paper grain, soft rounded geometry, no gradients, no motion lines or burst marks, no text, no letters, " +
  "no numbers, no logos, no brand marks, no UI screenshots.";

// What can have an illustration. Each kind is a folder in the public Blob
// store, with its images and its own manifest, keyed by slug.
export const illustrationKinds = ["mods", "skills", "plugins"] as const;

export type IllustrationKind = (typeof illustrationKinds)[number];

export function manifestPathnameFor(kind: IllustrationKind): string {
  return `${kind}/manifest.json`;
}

// Where the illustrate workflow publishes the mods' manifest, in the
// public Blob store.
export const manifestPathname = manifestPathnameFor("mods");

// The mods' README at a branch or commit, which the deployed site reads for
// subjects. A push reads it at its own commit, so a later push to main cannot
// change what an earlier one draws.
export function modsReadmeUrl(ref = "main"): string {
  if (!/^[\w.-]+$/.test(ref)) {
    throw new Error(`Not a branch or commit: ${ref}`);
  }
  return `https://raw.githubusercontent.com/tartinerlabs/skills/${ref}/mods/README.md`;
}

// The text of a file from a GitHub contents API answer, or null when the
// answer is not one.
export function contentsText(value: unknown): string | null {
  if (
    !isRecord(value) ||
    value.encoding !== "base64" ||
    typeof value.content !== "string"
  ) {
    return null;
  }
  return Buffer.from(value.content, "base64").toString("utf8");
}

// One published illustration, keyed by the mod's slug in the manifest.
export type ModImage = {
  url: string;
  alt: string;
  prompt: string;
  model: string;
  updatedAt: string;
  // The README subject the picture was drawn from. Entries published before
  // it was recorded have none.
  subject?: string;
};

export type ModImages = Record<string, ModImage>;

// What the pages need of an entry.
export type ModImageView = { url: string; alt: string };

// The full prompt for a subject, with any redraw feedback appended.
export function illustrationPrompt(subject: string, feedback?: string): string {
  const extra = feedback?.trim();
  return `${illustrationStyle} Subject: ${subject.trim()}${extra ? ` ${extra}` : ""}`;
}

// Twelve hex characters of the prompt and settings: a changed prompt gets a
// new file name, so every image URL can be cached forever.
export function illustrationHash(prompt: string): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        model: illustrationModel,
        size: illustrationSize,
        prompt,
      }),
    )
    .digest("hex")
    .slice(0, 12);
}

export function illustrationPathname(
  slug: string,
  hash: string,
  kind: IllustrationKind = "mods",
): string {
  return `${kind}/${slug}-${hash}.webp`;
}

// A published image's pathname, checked against the slug it is for.
export function isIllustrationPathname(
  slug: string,
  pathname: string,
  kind: IllustrationKind = "mods",
): boolean {
  return new RegExp(
    `^${kind}/${slug.replace(/[^\w-]/g, "")}-[0-9a-f]{12}\\.webp$`,
  ).test(pathname);
}

// The subject in a mod's README section: the `<!-- illustration: … -->`
// comment between its `### <icon> <name>` heading and the next heading.
export function readIllustrationSubject(
  readme: string,
  slug: string,
): string | null {
  const lines = readme.split("\n");
  const start = lines.findIndex(
    (line) => line.startsWith("### ") && line.split(" ").at(-1) === slug,
  );
  if (start < 0) {
    return null;
  }
  const end = lines.findIndex(
    (line, index) => index > start && /^#{1,3} /.test(line),
  );
  const body = lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
  const subject = /<!--\s*illustration:\s*([\s\S]*?)\s*-->/.exec(body)?.[1];
  return subject ? subject.replace(/\s+/g, " ") : null;
}

// Every mod slug with a section in the README, in order.
export function readModSlugs(readme: string): string[] {
  return readme
    .split("\n")
    .filter((line) => line.startsWith("### "))
    .map((line) => line.split(" ").at(-1) ?? "")
    .filter((slug) => /^[\w-]+$/.test(slug));
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

// A manifest as read from Blob: entries that are not well
// formed are dropped, and anything that is not an object gives none.
export function parseModImages(input: unknown): ModImages {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }
  const images: ModImages = {};
  for (const [slug, entry] of Object.entries(input)) {
    if (entry === null || typeof entry !== "object") {
      continue;
    }
    const { url, alt, prompt, model, updatedAt, subject } = entry as Record<
      string,
      unknown
    >;
    if (
      /^[\w-]+$/.test(slug) &&
      isText(url) &&
      url.startsWith("https://") &&
      isText(alt) &&
      isText(prompt) &&
      isText(model) &&
      isText(updatedAt)
    ) {
      images[slug] = isText(subject)
        ? { url, alt, prompt, model, updatedAt, subject }
        : { url, alt, prompt, model, updatedAt };
    }
  }
  return images;
}

function normalise(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

// Whether a mod needs a new picture for its README subject: it has none, or
// the one it has was drawn from another subject. Entries without a recorded
// subject are judged by their prompt, which redraw feedback may extend.
export function isStale(entry: ModImage | undefined, subject: string): boolean {
  if (!entry) {
    return true;
  }
  if (entry.subject !== undefined) {
    return normalise(entry.subject) !== normalise(subject);
  }
  // Only the subject counts, so a change to the shared style redraws
  // nothing: the prompt is read from its "Subject:" on.
  const marker = " Subject: ";
  const at = entry.prompt.indexOf(marker);
  const drawn = at === -1 ? "" : entry.prompt.slice(at + marker.length);
  const wanted = normalise(subject);
  return drawn !== wanted && !drawn.startsWith(`${wanted} `);
}

// The mods to draw: those with a subject whose picture is missing or stale,
// in README order. With `main`, the README on main, only subjects that are
// still the same there count: a late or repeated delivery of an older push,
// or a push of a commit that never reached main, draws nothing over them.
export function staleModSlugs(
  readme: string,
  manifest: ModImages,
  main?: string,
): string[] {
  return readModSlugs(readme).filter((slug) => {
    const subject = readIllustrationSubject(readme, slug);
    return (
      subject !== null &&
      isStale(manifest[slug], subject) &&
      (main === undefined || readIllustrationSubject(main, slug) === subject)
    );
  });
}

// The most pictures one push may draw. A push over it draws nothing, so a
// mistaken README edit cannot spend a run of image calls.
export const maxDrawsPerPush = 3;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// The commit a GitHub push payload left main at, or null for a push to any
// other branch, a deleted branch, or a payload that is not a push.
export function mainPushSha(payload: unknown): string | null {
  if (
    !isRecord(payload) ||
    payload.ref !== "refs/heads/main" ||
    payload.deleted === true ||
    typeof payload.after !== "string" ||
    !/^[0-9a-f]{40}$/.test(payload.after)
  ) {
    return null;
  }
  return payload.after;
}

// A GitHub push payload that may have changed the mods README on main, as the
// commit to read it at. A commit that adds or modifies the README counts; one
// that only removes it cannot need a picture. The payload lists up to 2048
// commits and may leave out a commit's file lists, so a push it cannot rule
// out counts too: staleModSlugs then decides what, if anything, to draw.
export function pushTouchesModsReadme(
  payload: unknown,
): { sha: string } | null {
  const sha = mainPushSha(payload);
  if (sha === null || !isRecord(payload)) {
    return null;
  }
  const commits = payload.commits;
  if (!Array.isArray(commits)) {
    return { sha };
  }
  const touches = commits.some((commit) => {
    if (
      !isRecord(commit) ||
      !Array.isArray(commit.added) ||
      !Array.isArray(commit.modified)
    ) {
      return true;
    }
    return [...commit.added, ...commit.modified].includes("mods/README.md");
  });
  return touches ? { sha } : null;
}

// The cache tag on the pages' read of each kind's manifest. A publish
// revalidates its kind's tag.
export const illustrationTags: Record<IllustrationKind, string> = {
  mods: "mod:images",
  skills: "skill:images",
  plugins: "plugin:images",
};

export const modImagesTag = illustrationTags.mods;

// The host of the public Blob store the illustrate workflow publishes to,
// from the `BLOB_STORE_ID` that connecting the store sets (`store_…`). A
// public store answers at its ID, lowercased and without the prefix.
export function modImagesHost(storeId: string | undefined): string | null {
  const store = /^(?:store_)?([a-z0-9]+)$/i.exec(storeId ?? "")?.[1];
  return store ? `${store.toLowerCase()}.public.blob.vercel-storage.com` : null;
}

// The slug → image map the pages read, from a kind's manifest: only url and
// alt, and only images under the kind's folder on the store's own host, which
// is all that `images.remotePatterns` in next.config.ts allows. Any other URL
// would make next/image throw in development and answer 400 in production.
export function modImageViews(
  manifest: unknown,
  host: string,
  kind: IllustrationKind = "mods",
): Record<string, ModImageView> {
  const views: Record<string, ModImageView> = {};
  for (const [slug, { url, alt }] of Object.entries(parseModImages(manifest))) {
    if (!URL.canParse(url)) {
      continue;
    }
    const { hostname, pathname, search } = new URL(url);
    if (
      hostname === host &&
      pathname.startsWith(`/${kind}/`) &&
      search === ""
    ) {
      views[slug] = { url, alt };
    }
  }
  return views;
}
