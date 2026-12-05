import { collections } from "@repo/catalog";
import { ogImage, ogSize } from "@/lib/og-image";
import { getSkills } from "@/lib/skills";

// One card per skill, drawn at build time with the skill pages: the skill
// files are not part of the deployed server, so every card has to come from
// generateStaticParams. A generateImageMetadata export would add an image id
// to the address that the params here can't prerender, and the cards would
// then be drawn per request and fail. That rules out alt text per skill: the
// page around the card names the skill.

export const alt =
  "A Tartiner Labs skills card with the skill's name, its command and what it does.";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map(({ name }) => ({ name })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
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
  return ogImage({
    path: skill.command,
    title: skill.title,
    line: skill.about,
  });
}
