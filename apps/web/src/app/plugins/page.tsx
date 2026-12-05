import { collections } from "@repo/catalog";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { getImages } from "@/lib/mods";
import { getPlugins, pluginsLead } from "@/lib/plugins";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The skills are read from the repository at build time, so the whole page
// has to come from the prerender.
export const ensureStatic = "navigation";

const numbers = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
];

const count = numbers[collections.length] ?? String(collections.length);

export const metadata: Metadata = {
  title: "Plugins",
  description: `${count} free plugins for Claude, Codex, Cursor and other AI agents, each installing a set of related skills in one go.`,
  alternates: {
    canonical: "/plugins",
    types: { "text/markdown": "/plugins.md" },
  },
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default async function PluginsPage() {
  const skills = getSkills();
  const plugins = getPlugins(skills);
  const pageUrl = new URL("/plugins", siteUrl).href;
  // A cached read, so the page stays fully prerendered. The picture column
  // shows from md up once any plugin has a picture, so the rows stay aligned.
  const images = await getImages("plugins");
  const pictured = plugins.some((plugin) => images[plugin.name] !== undefined);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-16 px-[clamp(20px,4vw,56px)] pt-10 pb-24"
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              name: "Plugins",
              description: pluginsLead,
              url: pageUrl,
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: plugins.length,
                itemListElement: plugins.map((plugin, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: `${plugin.title} plugin`,
                  url: new URL(`/plugins/${plugin.name}`, siteUrl).href,
                })),
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "All skills",
                  item: siteUrl.href,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Plugins",
                  item: pageUrl,
                },
              ],
            },
          ],
        }}
      />
      <div className="flex max-w-[860px] flex-col gap-5">
        <code className="type-path text-muted">
          /plugins · {pad(plugins.length)} plugins · {pad(skills.length)} skills
        </code>
        <h1 className="type-display-sm m-0">
          {numbers[plugins.length] ?? plugins.length} sets of skills. One
          install <span className="smear">each.</span>
        </h1>
        <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
          {pluginsLead}
        </p>
      </div>

      <ol className="m-0 flex list-none flex-col border-b border-border p-0">
        {plugins.map((plugin, index) => (
          <li key={plugin.name}>
            <Link
              href={`/plugins/${plugin.name}`}
              className={`grid grid-cols-[minmax(0,1fr)_24px] items-start gap-6 border-t border-border px-6 py-7 transition-colors hover:bg-surface-secondary ${pictured ? "md:grid-cols-[88px_minmax(0,1fr)_minmax(0,240px)_24px]" : "md:grid-cols-[88px_minmax(0,1fr)_24px]"}`}
            >
              <span aria-hidden="true" className="type-number hidden md:block">
                {pad(index + 1)}
              </span>
              <span className="flex flex-col gap-3">
                <span className="flex flex-wrap items-baseline gap-3">
                  <span className="text-[2rem] font-bold tracking-[-0.04em]">
                    {plugin.title}
                  </span>
                  <span className="type-path text-muted">
                    /{plugin.name} · {pad(plugin.skills.length)} skills
                  </span>
                </span>
                <span className="max-w-[680px] text-[1.0625rem] leading-normal text-muted">
                  {plugin.about}
                </span>
                <span className="type-path flex flex-wrap gap-2">
                  {plugin.skills.map((skill) => (
                    <span
                      key={skill.name}
                      className="rounded-full bg-surface px-4 py-2"
                    >
                      {skill.title}
                    </span>
                  ))}
                </span>
              </span>
              {pictured ? (
                // The title already names the link, so the picture stays
                // decorative here; its alt text is on the plugin's own page.
                <span className="hidden md:block">
                  {images[plugin.name] === undefined ? null : (
                    <Image
                      src={images[plugin.name].url}
                      alt=""
                      width={1536}
                      height={1024}
                      sizes="240px"
                      className="aspect-[3/2] h-auto w-full rounded-2xl object-cover"
                    />
                  )}
                </span>
              ) : null}
              <span
                aria-hidden="true"
                className="text-muted inline-flex items-center gap-1"
              >
                <ArrowRight />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
