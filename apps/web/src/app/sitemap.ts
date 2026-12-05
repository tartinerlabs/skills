import { collections } from "@repo/validate-skills/catalog";
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// The directory and one page per shipped skill.
export default function sitemap(): MetadataRoute.Sitemap {
  const skills = collections.flatMap((collection) => collection.skills);
  return [
    { url: new URL("/", siteUrl).href },
    ...skills.map((name) => ({
      url: new URL(`/skills/${name}`, siteUrl).href,
    })),
  ];
}
