// The illustrations of mods, skills and plugins: what the eve agent draws and
// publishes, and what the site shows. The agent (apps/web/agent) and the site
// both import this file, so it stays free of Next.js and server-only imports.

import { createHash } from "node:crypto";

// The image model, through AI Gateway.
export const illustrationModel = "openai/gpt-image-2.6-flare";

export const illustrationSize = "1536x1024";

// The look every illustration shares. Each adds its own subject: a mod in an
// `<!-- illustration: … -->` comment under its heading in mods/README.md, a
// skill in its SKILL.md's `metadata.illustration`, and a plugin in the site's
// words for it (`pluginCopy` in src/lib/plugins.ts).
export const illustrationStyle =
  "Minimal flat editorial illustration, wide 3:2 landscape composition with generous empty space. " +
  "Pale cool blue-grey background (#EEF2F7). Shapes drawn in deep navy ink (#1B2333) with exactly one " +
  "cobalt blue accent (#3D5AFE), subtle paper grain, soft rounded geometry, no gradients, no text, " +
  "no letters, no numbers, no logos, no brand marks, no UI screenshots.";

// What can have an illustration. Each kind is a folder in the public Blob
// store, with its images and its own manifest, keyed by slug.
export const illustrationKinds = ["mods", "skills", "plugins"] as const;

export type IllustrationKind = (typeof illustrationKinds)[number];

export function manifestPathnameFor(kind: IllustrationKind): string {
  return `${kind}/manifest.json`;
}

// Where the agent publishes the mods' manifest, in the public Blob store.
export const manifestPathname = manifestPathnameFor("mods");

// The mods' README on main, which the deployed agent reads for subjects.
export const modsReadmeUrl =
  "https://raw.githubusercontent.com/tartinerlabs/skills/main/mods/README.md";

// One published illustration, keyed by the mod's slug in the manifest.
export type ModImage = {
  url: string;
  alt: string;
  prompt: string;
  model: string;
  updatedAt: string;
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
    const { url, alt, prompt, model, updatedAt } = entry as Record<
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
      images[slug] = { url, alt, prompt, model, updatedAt };
    }
  }
  return images;
}

// The cache tag on the pages' read of each kind's manifest. A publish
// revalidates its kind's tag.
export const illustrationTags: Record<IllustrationKind, string> = {
  mods: "mod:images",
  skills: "skill:images",
  plugins: "plugin:images",
};

export const modImagesTag = illustrationTags.mods;

// The host of the public Blob store the agent publishes to, from the
// `BLOB_STORE_ID` that connecting the store sets (`store_…`). A public store
// answers at its ID, lowercased and without the prefix.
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
