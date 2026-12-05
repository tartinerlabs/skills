import { collections } from "@repo/validate-skills/catalog";
import type { MetadataRoute } from "next";
import { landings } from "@/lib/landing";
import { siteUrl } from "@/lib/site";

// The directory, the guide pages and one page per shipped skill.
export default function sitemap(): MetadataRoute.Sitemap {
  const skills = collections.flatMap((collection) => collection.skills);
  return [
    { url: new URL("/", siteUrl).href },
    ...landings.map((landing) => ({
      url: new URL(landing.path, siteUrl).href,
    })),
    ...skills.map((name) => ({
      url: new URL(`/skills/${name}`, siteUrl).href,
    })),
  ];
}
