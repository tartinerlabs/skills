import { collections } from "@repo/catalog";
import { notFoundMarkdown, pluginMarkdown } from "@/lib/markdown";
import { getPlugins } from "@/lib/plugins";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The Markdown version of a plugin page, served at /plugins/<name>.md (see the
// rewrite in next.config.ts) and built with the pages: the skill files are
// not part of the deployed server. A request for the page itself with
// Accept: text/markdown is rewritten here too.

function notFound() {
  return new Response(notFoundMarkdown(siteUrl), {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
    },
  });
}

export function generateStaticParams() {
  return collections.map(({ name }) => ({ name }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/plugins/[name]/markdown">,
) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (!collections.some((collection) => collection.name === name)) {
    return notFound();
  }
  const plugin = getPlugins(getSkills()).find((p) => p.name === name);
  if (plugin === undefined) {
    return notFound();
  }
  return new Response(pluginMarkdown(plugin, siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      // Search engines should list the page, not this copy of it.
      Link: `<${new URL(`/plugins/${plugin.name}`, siteUrl).href}>; rel="canonical"`,
    },
  });
}
