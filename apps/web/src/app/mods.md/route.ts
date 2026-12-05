import { modsMarkdown } from "@/lib/markdown";
import { getMods } from "@/lib/mods";
import { siteUrl } from "@/lib/site";

// The /mods page as Markdown, built with the pages: the mod files are not
// part of the deployed server. A request for /mods with
// Accept: text/markdown is rewritten here.
export function GET() {
  return new Response(modsMarkdown(getMods(), siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      // Search engines should list the page, not this copy of it.
      Link: `<${new URL("/mods", siteUrl).href}>; rel="canonical"`,
    },
  });
}
