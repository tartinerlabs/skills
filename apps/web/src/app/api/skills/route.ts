import { json, skillSummary } from "@/lib/api";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The skill list as JSON, built with the pages: the skill files are not part
// of the deployed server. /openapi.json describes it.
export function GET() {
  const skills = getSkills().map((skill) => skillSummary(skill, siteUrl));
  return json({ count: skills.length, skills });
}
