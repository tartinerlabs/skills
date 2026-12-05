import { collections } from "@repo/catalog";
import { skillMarkdown } from "@/lib/markdown";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The Markdown version of a skill page, served at /skills/<name>.md (see the
// rewrite in next.config.ts) and built with the pages: the skill files are
// not part of the deployed server.

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map(({ name }) => ({ name })),
  );
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/skills/[name]/markdown">,
) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (
    !collections.some((collection) =>
      collection.skills.some((skill) => skill.name === name),
    )
  ) {
    return new Response("Not found", { status: 404 });
  }
  const skill = getSkills().find((s) => s.name === name);
  if (skill === undefined) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(skillMarkdown(skill, siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Search engines should list the page, not this copy of it.
      Link: `<${new URL(`/skills/${skill.name}`, siteUrl).href}>; rel="canonical"`,
    },
  });
}
