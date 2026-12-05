import { defineWorkflowTool } from "eve/tools";
import { FatalError, RetryableError } from "eve/workflow";
import { z } from "zod";

type Publish = { slug: string; url: string; alt: string; prompt: string };

// Checks the draft is one this agent drew for this mod, then rewrites the
// manifest entry for the slug. Throws before writing anything when a check
// fails.
async function writeManifest({ slug, url, alt, prompt }: Publish) {
  "use step";
  const {
    illustrationHash,
    illustrationModel,
    illustrationPathname,
    isIllustrationPathname,
    manifestPathname,
    modsReadmeUrl,
    parseModImages,
    readModSlugs,
  } = await import("../../src/lib/mod-images");

  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (
    parsed === null ||
    parsed.protocol !== "https:" ||
    !parsed.hostname.endsWith(".public.blob.vercel-storage.com") ||
    !isIllustrationPathname(slug, parsed.pathname.slice(1))
  ) {
    throw new FatalError(
      `${url} is not a draft for "${slug}" in the public Blob store. Publish only a URL that draw-illustration returned.`,
    );
  }
  // The file name carries the prompt's hash, so the manifest can only record
  // the prompt that drew this picture.
  if (
    illustrationPathname(slug, illustrationHash(prompt)) !==
    parsed.pathname.slice(1)
  ) {
    throw new FatalError(
      `The prompt does not match ${url}. Pass the prompt draw-illustration returned with it.`,
    );
  }

  const response = await fetch(modsReadmeUrl);
  if (!response.ok) {
    throw new Error(
      `Could not read the mods README (HTTP ${response.status}).`,
    );
  }
  if (!readModSlugs(await response.text()).includes(slug)) {
    throw new FatalError(`There is no mod called "${slug}" in the README.`);
  }

  const { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } =
    await import("@vercel/blob");

  // The image must exist in this store, or the site would show a broken one.
  try {
    await head(url);
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      throw new FatalError(`${url} does not exist in the Blob store.`);
    }
    throw error;
  }

  // The content and its etag come from the same read. A public read can be a
  // CDN copy up to a minute old; its etag is then stale too, so `ifMatch`
  // refuses the write instead of dropping an entry published meanwhile, and
  // the step retries until the CDN catches up. The CDN compresses the file
  // and marks its etag weak (`W/"…"`), which `ifMatch` never accepts, so the
  // mark comes off: what is left is the store's own etag.
  const current = await get(manifestPathname, { access: "public" });
  const etag =
    current?.statusCode === 200
      ? current.blob.etag.replace(/^W\//, "")
      : undefined;
  const manifest = parseModImages(
    current?.statusCode === 200
      ? await new Response(current.stream).json()
      : {},
  );

  manifest[slug] = {
    url,
    alt,
    prompt,
    model: illustrationModel,
    updatedAt: new Date().toISOString(),
  };
  try {
    await put(manifestPathname, JSON.stringify(manifest, null, 2), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      // Cached as long as the images: a read that hits the CDN cache is not
      // a Blob operation, and an overwrite still replaces the cached copy
      // within a minute, whatever the max age.
      cacheControlMaxAge: 31_536_000,
      ...(etag ? { ifMatch: etag } : {}),
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) {
      throw new RetryableError("The manifest changed meanwhile.", {
        retryAfter: "20s",
      });
    }
    throw error;
  }
}

// Resolves once the store's public address serves the manifest with this
// entry, which is what the next build reads. After an overwrite the Blob CDN
// can keep the old copy for up to a minute; a site that read it would
// cache the manifest without the new picture. Until then the step asks to be retried,
// so the workflow waits on the retry without holding compute.
async function manifestIsLive({ slug, url, alt }: Publish): Promise<void> {
  "use step";
  const { manifestPathname, parseModImages } = await import(
    "../../src/lib/mod-images"
  );
  // The draft's URL was checked to be in the public store, so the manifest
  // is at the same origin.
  const source = new URL(`/${manifestPathname}`, url);
  const response = await fetch(source, { cache: "no-store" });
  const entry = response.ok
    ? parseModImages(await response.json())[slug]
    : undefined;
  if (entry?.url !== url || entry.alt !== alt) {
    throw new RetryableError(`${source} still serves the old manifest.`, {
      retryAfter: "10s",
    });
  }
}
// Nine checks over 80 seconds, past the minute the CDN may take. When they
// run out the publish fails and the site is not refreshed.
manifestIsLive.maxRetries = 8;

// Asks the production site to read the manifest again, signed with this
// project's own Vercel OIDC token, so no secret is involved. Off Vercel there
// is no production address to call, and the site keeps its cached copy.
async function refreshSite(): Promise<"started" | "needed"> {
  "use step";
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) {
    return "needed";
  }
  const { getVercelOidcToken } = await import("@vercel/oidc");
  const response = await fetch(`https://${host}/api/revalidate/mods`, {
    method: "POST",
    headers: { authorization: `Bearer ${await getVercelOidcToken()}` },
  });
  if (!response.ok) {
    throw new Error(`The site answered HTTP ${response.status}.`);
  }
  return "started";
}

export default defineWorkflowTool({
  description:
    "Publish a draft as a mod's illustration: write it into the site's manifest, then have the site read it again. Only for a URL that draw-illustration returned in this conversation and that passed every check.",
  inputSchema: z.object({
    slug: z.string().regex(/^[\w-]+$/),
    url: z.string().url(),
    alt: z
      .string()
      .min(1)
      .describe("One plain sentence describing what the picture shows."),
    prompt: z
      .string()
      .min(1)
      .describe("The prompt draw-illustration returned."),
  }),
  async execute(input) {
    "use workflow";
    await writeManifest(input);
    await manifestIsLive(input);
    const refresh = await refreshSite();
    return {
      slug: input.slug,
      url: input.url,
      published: true,
      refresh,
      note:
        refresh === "started"
          ? "The site shows the new picture once its pages regenerate, usually on the second visit."
          : "This agent is not running on Vercel, so the site was not told: redeploy the site to show the new picture.",
    };
  },
});
