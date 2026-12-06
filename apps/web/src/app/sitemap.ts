import { collections } from "@repo/catalog";
import type { MetadataRoute } from "next";
import { landings } from "@/lib/landing";
import { getMods } from "@/lib/mods";
import { infoPages } from "@/lib/pages";
import { siteUrl } from "@/lib/site";
import { isSponsorPageOpen } from "@/lib/sponsor";

// The directory, the guide pages, one page per shipped skill, the plugins
// and mods pages with one page per plugin and per mod, the stats page, the
// sponsor page while it is open, and the pages about the site.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sponsorPageOpen = await isSponsorPageOpen();
  const skills = collections.flatMap((collection) => collection.skills);
  return [
    { url: new URL("/", siteUrl).href },
    ...landings.map((landing) => ({
      url: new URL(landing.path, siteUrl).href,
    })),
    ...skills.map(({ name }) => ({
      url: new URL(`/skills/${name}`, siteUrl).href,
    })),
    { url: new URL("/plugins", siteUrl).href },
    ...collections.map(({ name }) => ({
      url: new URL(`/plugins/${name}`, siteUrl).href,
    })),
    { url: new URL("/mods", siteUrl).href },
    ...getMods().map(({ name }) => ({
      url: new URL(`/mods/${name}`, siteUrl).href,
    })),
    { url: new URL("/stats", siteUrl).href },
    ...(sponsorPageOpen ? [{ url: new URL("/sponsor", siteUrl).href }] : []),
    ...Object.values(infoPages).map((page) => ({
      url: new URL(page.path, siteUrl).href,
    })),
  ];
}
