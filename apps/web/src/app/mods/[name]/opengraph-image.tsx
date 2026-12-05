import { getMods } from "@/lib/mods";
import { ogImage, ogSize } from "@/lib/og-image";

// One card per mod, drawn at build time with the mod pages: the mod files
// are not part of the deployed server.

export function generateStaticParams() {
  return getMods().map(({ name }) => ({ name }));
}

// One image per mod, with alt text that names the mod and says what it does,
// the same words the card shows.
export function generateImageMetadata({
  params,
}: {
  params: { name: string };
}) {
  const mod = getMods().find((m) => m.name === params.name);
  if (mod === undefined) {
    return [];
  }
  return [
    {
      id: "card",
      alt: `${mod.title}, a Claude Code mod: ${mod.summary}`,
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
  const mod = getMods().find((m) => m.name === name);
  if (mod === undefined) {
    return new Response("Not found", { status: 404 });
  }
  return ogImage({
    path: `/mods/${mod.name}`,
    title: mod.title,
    line: mod.summary,
  });
}
