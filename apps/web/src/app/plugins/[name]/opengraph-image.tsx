import { collections } from "@repo/catalog";
import { ogImage, ogSize } from "@/lib/og-image";
import { getPlugins } from "@/lib/plugins";
import { getSkills } from "@/lib/skills";

// One card per plugin, drawn at build time with the plugin pages: the skill
// files are not part of the deployed server.

export function generateStaticParams() {
  return collections.map(({ name }) => ({ name }));
}

// One image per plugin, with alt text that names the plugin and says what it
// covers, the same words the card shows.
export function generateImageMetadata({
  params,
}: {
  params: { name: string };
}) {
  const plugin = collections.some(
    (collection) => collection.name === params.name,
  )
    ? getPlugins(getSkills()).find((p) => p.name === params.name)
    : undefined;
  if (plugin === undefined) {
    return [];
  }
  return [
    {
      id: "card",
      alt: `${plugin.title} plugin: ${plugin.about}`,
      size: ogSize,
      contentType: "image/png",
    },
  ];
}

export default async function Image({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (!collections.some((collection) => collection.name === name)) {
    return new Response("Not found", { status: 404 });
  }
  const plugin = getPlugins(getSkills()).find((p) => p.name === name);
  if (plugin === undefined) {
    return new Response("Not found", { status: 404 });
  }
  return ogImage({
    path: `/plugins/${plugin.name}`,
    title: `${plugin.title} plugin`,
    line: plugin.about,
  });
}
