import { pluginsMarkdown } from "@/lib/markdown";
import { getPlugins } from "@/lib/plugins";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The /plugins page as Markdown, built with the pages: the skill files are
// not part of the deployed server. A request for /plugins with
// Accept: text/markdown is rewritten here.
export function GET() {
  return new Response(pluginsMarkdown(getPlugins(getSkills()), siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      // Search engines should list the page, not this copy of it.
      Link: `<${new URL("/plugins", siteUrl).href}>; rel="canonical"`,
    },
  });
}
