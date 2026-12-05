import { collections } from "@repo/catalog";
import { ogImage, ogSize } from "@/lib/og-image";
import { getSkills } from "@/lib/skills";

// One card per skill, drawn at build time with the skill pages: the skill
// files are not part of the deployed server.

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map(({ name }) => ({ name })),
  );
}

// One image per skill, with alt text that names the skill and says what it
// does, the same words the card shows.
export function generateImageMetadata({
  params,
}: {
  params: { name: string };
}) {
  const skill = collections.some((collection) =>
    collection.skills.some((skill) => skill.name === params.name),
  )
    ? getSkills().find((s) => s.name === params.name)
    : undefined;
  if (skill === undefined) {
    return [];
  }
  return [
    {
      id: "card",
      alt: `${skill.title} (${skill.command}): ${skill.about}`,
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
