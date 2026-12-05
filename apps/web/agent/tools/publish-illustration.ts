import { defineWorkflowTool } from "eve/tools";
import { FatalError, RetryableError, sleep } from "eve/workflow";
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
  // the step retries until the CDN catches up.
  const current = await get(manifestPathname, { access: "public" });
  const etag = current?.statusCode === 200 ? current.blob.etag : undefined;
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

// Whether the store's public address serves the manifest with this entry,
// which is what the next build reads. After an overwrite the Blob CDN can
// keep the old copy for up to a minute; a build that read it would prerender
// without the new picture.
async function manifestIsLive({ slug, url, alt }: Publish): Promise<boolean> {
  "use step";
  const { manifestPathname, parseModImages } = await import(
    "../../src/lib/mod-images"
  );
  // The draft's URL was checked to be in the public store, so the manifest
  // is at the same origin.
  const response = await fetch(new URL(`/${manifestPathname}`, url), {
    cache: "no-store",
  });
  if (!response.ok) {
    return false;
  }
  const entry = parseModImages(await response.json())[slug];
  return entry?.url === url && entry.alt === alt;
}

async function triggerRedeploy(): Promise<"started" | "needed"> {
  "use step";
  const hook = process.env.MODS_DEPLOY_HOOK_URL;
  if (!hook) {
    return "needed";
  }
  const response = await fetch(hook, { method: "POST" });
  if (!response.ok) {
    // The hook URL is a secret, so only the status goes in the error.
    throw new Error(`The deploy hook answered HTTP ${response.status}.`);
  }
  return "started";
}

export default defineWorkflowTool({
  description:
    "Publish a draft as a mod's illustration: write it into the site's manifest, then redeploy the site. Only for a URL that draw-illustration returned in this conversation and that passed every check.",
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
    // Each check is a step and each pause a durable sleep, so the workflow
    // holds no compute while the CDN catches up.
    for (let check = 1; !(await manifestIsLive(input)); check++) {
      if (check === 18) {
        throw new FatalError(
          "The store still serves the old manifest 90 seconds after the write, so no redeploy started.",
        );
      }
      await sleep("5s");
    }
    const redeploy = await triggerRedeploy();
    return {
      slug: input.slug,
      url: input.url,
      published: true,
      redeploy,
      note:
        redeploy === "started"
          ? "The site is redeploying with the new picture."
          : "MODS_DEPLOY_HOOK_URL is not set: redeploy the site to show the new picture.",
    };
  },
});
