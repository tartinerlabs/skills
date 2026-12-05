import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "List every Claude Code mod in the mods README: whether it has an illustration subject, and whether a picture is already published (with its URL).",
  inputSchema: z.object({}),
  async execute(_input, ctx) {
    const {
      manifestPathname,
      modsReadmeUrl,
      parseModImages,
      readIllustrationSubject,
      readModSlugs,
    } = await import("../../src/lib/mod-images");

    const response = await fetch(modsReadmeUrl, { signal: ctx.abortSignal });
    if (!response.ok) {
      throw new Error(
        `Could not read the mods README (HTTP ${response.status}).`,
      );
    }
    const readme = await response.text();

    // No Blob credentials, or no manifest yet, means nothing is published:
    // the list is still useful for deciding what to draw.
    let published: ReturnType<typeof parseModImages> = {};
    let manifestRead = true;
    try {
      const { get } = await import("@vercel/blob");
      const result = await get(manifestPathname, { access: "public" });
      if (result?.statusCode === 200) {
        published = parseModImages(await new Response(result.stream).json());
      }
    } catch {
      manifestRead = false;
    }

    return {
      manifestRead,
      mods: readModSlugs(readme).map((slug) => ({
        slug,
        hasSubject: readIllustrationSubject(readme, slug) !== null,
        published: published[slug] !== undefined,
        url: published[slug]?.url,
      })),
    };
  },
});
