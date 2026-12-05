import { collections } from "@repo/catalog";
import { isSkillName, json, problem, skillDetail } from "@/lib/api";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// One skill as JSON, prerendered for every shipped skill. An unknown name
// gets a JSON problem before anything reads the skill files, which are not
// part of the deployed server.

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map(({ name }) => ({ name })),
  );
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/skills/[name]">,
) {
  const { name } = await params;
  const notFound = () =>
    problem(
      "skill_not_found",
      `There is no skill named "${name}".`,
      siteUrl,
      `/api/skills/${encodeURIComponent(name)}`,
    );
  if (!isSkillName(name)) {
    return notFound();
  }
  const skill = getSkills().find((s) => s.name === name);
  return skill === undefined ? notFound() : json(skillDetail(skill, siteUrl));
}
