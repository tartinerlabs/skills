import { collections } from "@repo/validate-skills/catalog";
import type { MetadataRoute } from "next";
import { infoPages } from "@/lib/pages";
import { siteUrl } from "@/lib/site";

// The directory, one page per shipped skill, and the pages about the site.
export default function sitemap(): MetadataRoute.Sitemap {
  const skills = collections.flatMap((collection) => collection.skills);
  return [
    { url: new URL("/", siteUrl).href },
    ...skills.map((name) => ({
      url: new URL(`/skills/${name}`, siteUrl).href,
    })),
    ...Object.values(infoPages).map((page) => ({
      url: new URL(page.path, siteUrl).href,
    })),
  ];
}
