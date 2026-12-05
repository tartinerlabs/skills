import { collections } from "@repo/validate-skills/catalog";
import { ogImage, ogSize } from "@/lib/og-image";

export const alt =
  "Tartiner Labs skills: skills that teach Claude how you work.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  const count = collections.reduce((sum, c) => sum + c.skills.length, 0);
  return ogImage({
    path: "/all-skills",
    title: "Skills that teach Claude how you work",
    line: `${count} free, open-source skills for Claude, Codex, Cursor and other AI agents.`,
  });
}
