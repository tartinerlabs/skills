import { modMarkdown, notFoundMarkdown } from "@/lib/markdown";
import { getMods } from "@/lib/mods";
import { siteUrl } from "@/lib/site";

// The Markdown version of a mod page, served at /mods/<name>.md (see the
// rewrite in next.config.ts) and built with the pages: the mod files are not
// part of the deployed server. A request for the page itself with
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
  return getMods().map(({ name }) => ({ name }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/mods/[name]/markdown">,
) {
  const { name } = await params;
  const mod = getMods().find((m) => m.name === name);
  if (mod === undefined) {
    return notFound();
  }
  return new Response(modMarkdown(mod, siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      // Search engines should list the page, not this copy of it.
      Link: `<${new URL(`/mods/${mod.name}`, siteUrl).href}>; rel="canonical"`,
    },
  });
}
