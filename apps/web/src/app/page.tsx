import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Directory } from "@/components/directory";
import { JsonLd } from "@/components/json-ld";
import { LandingLinks } from "@/components/landing-page";
import { StatsSummary } from "@/components/stats-summary";
import {
  featured,
  featuredShown,
  goalLabels,
  toDirectoryItem,
} from "@/lib/directory";
import { landingSkills, landings } from "@/lib/landing";
import { getMods } from "@/lib/mods";
import { getPlugins } from "@/lib/plugins";
import { siteName, siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";
import { getSponsor, isSponsorPageOpen } from "@/lib/sponsor";

// The skills are read from the repository at build time, so the whole page
// has to come from the prerender.
export const ensureStatic = "navigation";

// A page's openGraph replaces the layout's, so the site name and type are
// repeated. The clip is the opengraph-image card with its last word changing;
// apps that play og:video show it, and the rest keep the still image.
const previewVideo = new URL("/og.mp4", siteUrl).href;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    siteName,
    type: "website",
    videos: [
      {
        url: previewVideo,
        secureUrl: previewVideo,
        type: "video/mp4",
        width: 1200,
        height: 630,
      },
    ],
  },
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default async function Home() {
  const [sponsor, sponsorPageOpen] = await Promise.all([
    getSponsor(),
    isSponsorPageOpen(),
  ]);
  const skills = getSkills();
  const items = skills.map(toDirectoryItem);
  const plugins = getPlugins(skills);
  const mods = getMods();
  const picks = featured
    .slice(0, featuredShown)
    .flatMap((name) => skills.filter((skill) => skill.name === name));

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-5 px-[clamp(20px,4vw,56px)] pt-10 pb-24"
    >
      <h1 className="type-display-sm m-0">
        Skills that teach Claude how you <span className="smear">work.</span>
      </h1>
      <StatsSummary
        skills={skills.map(({ name, title, collection }) => ({
          name,
          title,
          collection,
        }))}
        plugins={plugins.map(({ name, title }) => ({ name, title }))}
      />
      <section
        aria-labelledby="featured-heading"
        className="flex flex-col gap-5 pt-6 pb-6"
      >
        <div className="flex flex-col gap-2">
          <code className="type-path text-muted">
            /featured · {pad(picks.length)}
          </code>
          <h2 id="featured-heading" className="type-heading m-0">
            Featured.{" "}
            <span className="text-muted">A good first skill for each job.</span>
          </h2>
        </div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 p-0">
          {picks.map((skill) => (
            <li key={skill.name}>
              <Link
                href={`/skills/${skill.name}`}
                className="flex h-full flex-col gap-2 rounded-3xl bg-surface p-5 shadow-surface transition-colors hover:bg-surface-secondary"
              >
                <span className="type-nav text-muted">
                  {goalLabels[skill.goal]}
                </span>
                <span className="text-xl font-semibold tracking-[-0.02em]">
                  {skill.title}
                </span>
                <span className="text-sm leading-normal text-muted">
                  {skill.shortDescription}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Directory
        items={items}
        sponsor={sponsor}
        sponsorPageOpen={sponsorPageOpen}
      />
      <div className="pt-11">
        <nav aria-labelledby="plugins-heading" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <code className="type-path text-muted">
                /plugins · {pad(plugins.length)}
              </code>
              <h2 id="plugins-heading" className="type-heading m-0">
                Get a whole set.{" "}
                <span className="text-muted">One install per plugin.</span>
              </h2>
            </div>
            <Link
              href="/plugins"
              className="link-mark type-cta inline-flex items-center gap-1"
            >
              All plugins <ArrowRight />
            </Link>
          </div>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 p-0">
            {plugins.map((plugin) => (
              <li key={plugin.name}>
                <Link
                  href={`/plugins/${plugin.name}`}
                  className="flex h-full flex-col gap-2 rounded-3xl bg-surface p-5 shadow-surface transition-colors hover:bg-surface-secondary"
                >
                  <span className="type-nav flex justify-between text-muted">
                    <span>/{plugin.name}</span>
                    <span>{plugin.skills.length} skills</span>
                  </span>
                  <span className="text-xl font-semibold tracking-[-0.02em]">
                    {plugin.title}
                  </span>
                  <span className="text-sm leading-normal text-muted">
                    {plugin.short}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="pt-11">
        <nav aria-labelledby="mods-heading" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <code className="type-path text-muted">
                /mods · {pad(mods.length)} · Claude Code only
              </code>
              <h2 id="mods-heading" className="type-heading m-0">
                Change Claude Code itself.{" "}
                <span className="text-muted">Mods.</span>
              </h2>
            </div>
            <Link
              href="/mods"
              className="link-mark type-cta inline-flex items-center gap-1"
            >
              All {mods.length} mods <ArrowRight />
            </Link>
          </div>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3 p-0">
            {mods.map((mod) => (
              <li key={mod.name}>
                <Link
                  href={`/mods/${mod.name}`}
                  className="flex h-full flex-col gap-2 rounded-3xl bg-surface p-5 shadow-surface transition-colors hover:bg-surface-secondary"
                >
                  <span className="text-lg font-semibold tracking-[-0.02em]">
                    {mod.title}
                  </span>
                  <span className="text-sm leading-normal text-muted">
                    {mod.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="pt-11">
        <LandingLinks
          heading="Guides."
          aside="The skills for your role or goal."
          items={landings.map((landing) => ({
            ...landing,
            count: landingSkills(landing, skills).length,
          }))}
        />
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: siteName,
              url: siteUrl.href,
              publisher: {
                "@type": "Organization",
                name: "Tartiner Labs",
                url: "https://tartinerlabs.com",
                sameAs: ["https://github.com/tartinerlabs"],
              },
            },
            {
              "@type": "ItemList",
              name: "Agent skills",
              numberOfItems: skills.length,
              itemListElement: skills.map((skill, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: skill.title,
                url: new URL(`/skills/${skill.name}`, siteUrl).href,
              })),
            },
            {
              "@type": "ItemList",
              name: "Plugins",
              numberOfItems: plugins.length,
              itemListElement: plugins.map((plugin, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: `${plugin.title} plugin`,
                url: new URL(`/plugins/${plugin.name}`, siteUrl).href,
              })),
            },
            {
              "@type": "ItemList",
              name: "Mods for Claude Code",
              numberOfItems: mods.length,
              itemListElement: mods.map((mod, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: mod.title,
                url: new URL(`/mods/${mod.name}`, siteUrl).href,
              })),
            },
          ],
        }}
      />
    </main>
  );
}
