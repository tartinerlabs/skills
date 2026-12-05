import { collections } from "@repo/catalog";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InstallPanel } from "@/components/install-panel";
import { JsonLd } from "@/components/json-ld";
import { getImages } from "@/lib/mods";
import { getPlugins } from "@/lib/plugins";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// Every plugin page comes from the prerender: the skill files are read at
// build time and are not part of the deployed server.
export const ensureStatic = "navigation";

// The whole page depends on the plugin name, so there is no shared App Shell
// worth prefetching across plugins; let navigations here block.
export const instant = false;

export function generateStaticParams() {
  return collections.map(({ name }) => ({ name }));
}

export async function generateMetadata({
  params,
}: PageProps<"/plugins/[name]">): Promise<Metadata> {
  const { name } = await params;
  if (!collections.some((collection) => collection.name === name)) {
    return {};
  }
  const plugin = getPlugins(getSkills()).find((p) => p.name === name);
  if (plugin === undefined) {
    return {};
  }
  return {
    title: {
      absolute: `${plugin.title} plugin · skills for Claude Code, Codex and Cursor`,
    },
    description: `${plugin.about} Free plugin for Claude Code, Codex, Cursor and other AI agents.`,
    alternates: {
      canonical: `/plugins/${plugin.name}`,
      types: { "text/markdown": `/plugins/${plugin.name}.md` },
    },
  };
}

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

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default async function PluginPage({
  params,
}: PageProps<"/plugins/[name]">) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (!collections.some((collection) => collection.name === name)) {
    notFound();
  }
  const plugins = getPlugins(getSkills());
  const plugin = plugins.find((p) => p.name === name);
  if (plugin === undefined) {
    notFound();
  }

  // A cached read, so the page stays fully prerendered.
  const image = (await getImages("plugins"))[plugin.name];
  const others = plugins.filter((p) => p.name !== plugin.name);
  const size = plugin.skills.length;
  const pageUrl = new URL(`/plugins/${plugin.name}`, siteUrl).href;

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
              "@type": "SoftwareApplication",
              name: `${plugin.title} plugin`,
              description: plugin.about,
              url: pageUrl,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "macOS, Windows, Linux",
              softwareVersion: plugin.version,
              license: `https://spdx.org/licenses/${plugin.license}.html`,
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
              author: {
                "@type": "Organization",
                name: "Tartiner Labs",
                url: "https://tartinerlabs.com",
              },
              installUrl: `${pageUrl}#install`,
              hasPart: plugin.skills.map((skill) => ({
                "@type": "SoftwareApplication",
                name: skill.title,
                url: new URL(`/skills/${skill.name}`, siteUrl).href,
              })),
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
                  item: new URL("/plugins", siteUrl).href,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: `${plugin.title} plugin`,
                  item: pageUrl,
                },
              ],
            },
          ],
        }}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-start gap-12">
        <div className="flex flex-col gap-6">
          <Link
            href="/plugins"
            className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft /> All plugins
          </Link>
          <div className="flex flex-col gap-3">
            <code className="type-path text-muted">/{plugin.name}</code>
            <h1 className="type-display m-0">
              <span className="smear">{plugin.title}.</span>
            </h1>
          </div>
          <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
            {plugin.about}
          </p>
          <ul
            aria-label="About this plugin"
            className="type-path m-0 flex list-none flex-wrap gap-2 p-0"
          >
            <li className="rounded-full bg-surface px-4 py-2">
              v{plugin.version}
            </li>
            <li className="rounded-full bg-surface px-4 py-2">{size} skills</li>
            <li className="rounded-full bg-surface px-4 py-2">
              {plugin.license} licence
            </li>
          </ul>
          {image === undefined ? null : (
            <figure className="m-0 max-w-[560px] overflow-hidden rounded-3xl bg-surface">
              <Image
                src={image.url}
                alt={image.alt}
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 560px, 100vw"
                loading="eager"
                className="aspect-[3/2] h-auto w-full object-cover"
              />
            </figure>
          )}
        </div>

        <InstallPanel collection={plugin.name} collectionSize={size} />
      </div>

      <section
        id="skills"
        aria-labelledby="skills-heading"
        className="flex scroll-mt-6 flex-col gap-5"
      >
        <h2 id="skills-heading" className="type-heading m-0">
          What’s in it.{" "}
          <span className="text-muted">
            {numbers[size] ?? size} skills, one install.
          </span>
        </h2>
        <ol className="m-0 flex list-none flex-col border-b border-border p-0">
          {plugin.skills.map((skill, index) => (
            <li key={skill.name}>
              <Link
                href={`/skills/${skill.name}`}
                className="grid grid-cols-[28px_minmax(0,1fr)_24px] items-baseline gap-x-5 gap-y-1 border-t border-border px-6 py-5 transition-colors hover:bg-surface-secondary md:grid-cols-[72px_minmax(0,1fr)_minmax(0,1.2fr)_24px]"
              >
                <span aria-hidden="true" className="type-index text-muted">
                  {pad(index + 1)}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-xl font-semibold tracking-[-0.02em]">
                    {skill.title}
                  </span>
                  <span className="type-nav text-muted">{skill.command}</span>
                </span>
                <span className="col-start-2 row-start-2 text-base leading-normal text-muted md:col-start-auto md:row-start-auto">
                  {skill.shortDescription}
                </span>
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
      </section>

      <section aria-labelledby="others-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="others-heading" className="type-heading m-0">
            Other plugins.
          </h2>
          <Link
            href="/plugins"
            className="link-mark type-cta inline-flex items-center gap-1"
          >
            See all {plugins.length} plugins <ArrowRight />
          </Link>
        </div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3 p-0">
          {others.map((other) => (
            <li key={other.name}>
              <Link
                href={`/plugins/${other.name}`}
                className="flex h-full flex-col gap-1 rounded-3xl bg-surface p-5 shadow-surface transition-colors hover:bg-surface-secondary"
              >
                <span className="type-nav text-muted">
                  /{other.name} · {other.skills.length} skills
                </span>
                <span className="text-lg font-semibold tracking-[-0.02em]">
                  {other.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
