import { defineWorkflowTool, toolOutput, toolOutputPart } from "eve/tools";
import { FatalError } from "eve/workflow";
import { z } from "zod";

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

export default defineWorkflowTool({
  description:
    "Draw one mod's illustration as a draft from the subject in the mods README, and attach the image so you can check it. Pass feedback to redraw with a correction. Drawing does not publish anything.",
  inputSchema: z.object({
    slug: z.string().regex(/^[\w-]+$/),
    feedback: z
      .string()
      .optional()
      .describe(
        "Every correction to apply to the subject, including earlier ones that still hold, as short instructions.",
      ),
  }),
  async execute({ slug, feedback }) {
    "use workflow";
    return await drawDraft(slug, feedback);
  },
  // The model sees the image itself, so it can check the draft before
  // offering it.
  toModelOutput(draft) {
    return toolOutput.content([
      toolOutputPart.text(
        `Draft for ${draft.slug}: ${draft.url}\nPrompt: ${draft.prompt}`,
      ),
      toolOutputPart.fileUrl(draft.url, { mediaType: "image/webp" }),
    ]);
  },
});
