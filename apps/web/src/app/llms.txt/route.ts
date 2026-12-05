import { llmsTxt } from "@/lib/markdown";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The index AI assistants read, built with the pages: the skill files are not
// part of the deployed server.
export function GET() {
  return new Response(llmsTxt(getSkills(), siteUrl), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
    },
  });
}
