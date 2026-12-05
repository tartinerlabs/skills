import { collections } from "@repo/validate-skills/catalog";
import { ogImage, ogSize } from "@/lib/og-image";
import { getSkills } from "@/lib/skills";

// One card per skill, drawn at build time with the skill pages: the skill
// files are not part of the deployed server.

export const alt = "The skill’s name and what it does, on a Tartiner Labs card";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map((name) => ({ name })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (!collections.some((collection) => collection.skills.includes(name))) {
    return new Response("Not found", { status: 404 });
  }
  const skill = getSkills().find((s) => s.name === name);
  if (skill === undefined) {
    return new Response("Not found", { status: 404 });
  }
  return ogImage({
    path: skill.command,
    title: skill.title,
    line: skill.about,
  });
}
