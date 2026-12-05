import { defineWorkflowTool } from "eve/tools";
import { FatalError, sleep } from "eve/workflow";
import { z } from "zod";

// A draft that fails its review is redrawn with the reviewer's correction,
// this many drafts at most.
const maxDrafts = 3;

// What the reviewer agent answers for one draft.
const Verdict = z.object({
  passes: z.boolean(),
  failed: z.array(z.string()),
  correction: z.string(),
  alt: z.string(),
});

type Draft = { slug: string; url: string; prompt: string; hash: string };

// One step does the drawing and the upload together, so a retry or a replay
// after a crash never draws twice for a finished upload, and the image bytes
// never become a recorded step result.
async function drawDraft(slug: string, feedback?: string): Promise<Draft> {
  "use step";
  const {
    illustrationHash,
    illustrationModel,
    illustrationPathname,
    illustrationPrompt,
    illustrationSize,
    modsReadmeUrl,
    readIllustrationSubject,
    readModSlugs,
  } = await import("../../src/lib/mod-images");

  const response = await fetch(modsReadmeUrl);
  if (!response.ok) {
    throw new Error(
      `Could not read the mods README (HTTP ${response.status}).`,
    );
  }
  const readme = await response.text();
  if (!readModSlugs(readme).includes(slug)) {
    throw new FatalError(`There is no mod called "${slug}" in the README.`);
  }
  const subject = readIllustrationSubject(readme, slug);
  if (subject === null) {
    throw new FatalError(
      `The mod "${slug}" has no <!-- illustration: … --> comment under its heading in mods/README.md, so there is nothing to draw yet.`,
    );
  }

  const prompt = illustrationPrompt(subject, feedback);
  const hash = illustrationHash(prompt);
  const pathname = illustrationPathname(slug, hash);
  const { BlobNotFoundError, head, put } = await import("@vercel/blob");

  // The same prompt names the same file, so an earlier draft of it is reused
  // rather than paid for again.
  try {
    const existing = await head(pathname);
    return { slug, url: existing.url, prompt, hash };
  } catch (error) {
    if (!(error instanceof BlobNotFoundError)) {
      throw error;
    }
  }

  const { generateImage } = await import("ai");
  let image: Awaited<ReturnType<typeof generateImage>>["image"];
  try {
    ({ image } = await generateImage({
      model: illustrationModel,
      prompt,
      size: illustrationSize,
      providerOptions: { openai: { quality: "medium", outputFormat: "webp" } },
    }));
  } catch (error) {
    // A refusal or bad request fails the same way every time; retrying the
    // step would only pay for it again. Through AI Gateway these arrive as
    // gateway errors rather than APICallError, so read the flag both carry.
    if (
      error instanceof Error &&
      "isRetryable" in error &&
      error.isRetryable === false
    ) {
      throw new FatalError(`The image model refused: ${error.message}`);
    }
    throw error;
  }
  if (image.mediaType !== "image/webp") {
    throw new FatalError(
      `The image model returned ${image.mediaType}, not WebP; nothing was uploaded.`,
    );
  }

  // Drafts go straight to their final, content-hashed name. Only the
  // manifest makes one live, so an unpublished draft is never shown.
  // The upload is retried here rather than by the step, so a failed upload
  // never draws (and pays for) the picture again.
  const body = Buffer.from(image.uint8Array);
  for (let attempt = 1; ; attempt++) {
    try {
      const blob = await put(pathname, body, {
        access: "public",
        contentType: "image/webp",
        addRandomSuffix: false,
        allowOverwrite: false,
        cacheControlMaxAge: 31_536_000,
      });
      return { slug, url: blob.url, prompt, hash };
    } catch (error) {
      // An upload whose answer was lost may still have landed; the draft is
      // then already there under its name.
      const landed = await head(pathname).catch(() => null);
      if (landed) {
        return { slug, url: landed.url, prompt, hash };
      }
      if (attempt === 3) {
        throw new FatalError(`Could not upload the draft: ${error}`);
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

type Publish = { slug: string; url: string; alt: string; prompt: string };

// Checks the draft is one this agent drew for this mod, then rewrites the
// manifest entry for the slug. Throws before writing anything when a check
// fails. Answers false when the manifest changed meanwhile, so the workflow
// can wait and try again.
async function writeManifest({
  slug,
  url,
  alt,
  prompt,
}: Publish): Promise<boolean> {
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
      `${url} is not a draft for "${slug}" in the public Blob store.`,
    );
  }
  // The file name carries the prompt's hash, so the manifest can only record
  // the prompt that drew this picture.
  if (
    illustrationPathname(slug, illustrationHash(prompt)) !==
    parsed.pathname.slice(1)
  ) {
    throw new FatalError(`The prompt does not match ${url}.`);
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

  const { BlobPreconditionFailedError, get, put } = await import(
    "@vercel/blob"
  );

  // The content and its etag come from the same read. A public read can be a
  // CDN copy up to a minute old; its etag is then stale too, so `ifMatch`
  // refuses the write instead of dropping an entry published meanwhile, and
  // the workflow tries again once the CDN has caught up. The CDN compresses the
  // file and marks its etag weak (`W/"…"`), which `ifMatch` never accepts, so the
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
      return false;
    }
    throw error;
  }
  return true;
}

// Whether the store's public address serves the manifest with this entry,
// which is what the site reads. After an overwrite the Blob CDN can keep the
// old copy for up to a minute; a site that read it would cache the manifest
// without the new picture.
async function manifestIsLive({ slug, url, alt }: Publish): Promise<boolean> {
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
  return entry?.url === url && entry.alt === alt;
}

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

type Result =
  | {
      slug: string;
      published: true;
      url: string;
      alt: string;
      drafts: number;
      refresh: "started" | "needed";
    }
  | { slug: string; published: false; drafts: number; failed: string[] };

export default defineWorkflowTool({
  description:
    "Illustrate one mod from start to finish: draw a draft from the subject in the mods README, have the reviewer check it, redraw with its corrections (three drafts at most), and publish the first draft that passes. Pass feedback to change a picture. A draft that never passes is not published.",
  inputSchema: z.object({
    slug: z.string().regex(/^[\w-]+$/),
    feedback: z
      .string()
      .optional()
      .describe(
        "Every correction the person asked for, including earlier ones that still hold, as short instructions.",
      ),
  }),
  async execute({ slug, feedback }, ctx): Promise<Result> {
    "use workflow";
    // Each redraw starts again from the README subject, so the corrections
    // add up.
    const corrections = feedback ? [feedback] : [];
    let failed: string[] = [];

    for (let drafts = 1; drafts <= maxDrafts; drafts++) {
      const draft = await drawDraft(slug, corrections.join(" ") || undefined);

      // A new reviewer session for each draft, so it judges this picture on
      // its own.
      const response = await ctx.agent("reviewer").send(
        [
          {
            type: "text",
            text: `Check this draft for the mod "${slug}".\n\nPrompt: ${draft.prompt}`,
          },
          { type: "file", data: draft.url, mediaType: "image/webp" },
        ],
        { outputSchema: Verdict, signal: ctx.abortSignal },
      );
      const review = await response.result();
      const verdict = Verdict.safeParse(review.data);
      if (review.status !== "completed" || !verdict.success) {
        throw new FatalError(
          `The reviewer gave no verdict on the draft for "${slug}"${review.error ? `: ${review.error.message}` : "."}`,
        );
      }

      if (!verdict.data.passes) {
        failed = verdict.data.failed;
        corrections.push(verdict.data.correction);
        continue;
      }

      const publish = {
        slug,
        url: draft.url,
        alt: verdict.data.alt,
        prompt: draft.prompt,
      };
      // Four tries a third of a minute apart, past the minute the CDN may
      // keep a stale manifest.
      for (let attempt = 1; !(await writeManifest(publish)); attempt++) {
        if (attempt === 4) {
          throw new FatalError(
            "The manifest kept changing, so nothing was published.",
          );
        }
        await sleep("20s");
      }
      // Nine checks over 80 seconds. When they run out the publish fails and
      // the site is not refreshed.
      for (let check = 1; !(await manifestIsLive(publish)); check++) {
        if (check === 9) {
          throw new FatalError(
            "The manifest is written, but the store still serves the old one. Redeploy the site to show the new picture.",
          );
        }
        await sleep("10s");
      }
      return {
        slug,
        published: true,
        url: draft.url,
        alt: verdict.data.alt,
        drafts,
        refresh: await refreshSite(),
      };
    }

    return { slug, published: false, drafts: maxDrafts, failed };
  },
});
