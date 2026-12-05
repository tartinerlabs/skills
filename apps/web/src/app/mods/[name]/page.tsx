import { Chip } from "@heroui/react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { ModInstall } from "@/components/mod-install";
import { readModImageViews } from "@/lib/mod-images";
import { getMods, modInstallCommands } from "@/lib/mods";
import { siteUrl } from "@/lib/site";

// Every mod page comes from the prerender: the mod files are read at build
// time and are not part of the deployed server.
export const ensureStatic = "navigation";

// The whole page depends on the mod name, so there is no shared App Shell
// worth prefetching across mods; let navigations here block.
export const instant = false;

export function generateStaticParams() {
  return getMods().map(({ name }) => ({ name }));
}

export async function generateMetadata({
  params,
}: PageProps<"/mods/[name]">): Promise<Metadata> {
  const { name } = await params;
  const mod = getMods().find((m) => m.name === name);
  if (mod === undefined) {
    return {};
  }
  return {
    title: { absolute: `${mod.title} · a mod for Claude Code` },
    description: `${mod.summary} Free mod for Claude Code.`,
    alternates: {
      canonical: `/mods/${mod.name}`,
      types: { "text/markdown": `/mods/${mod.name}.md` },
    },
  };
}

// The README paragraph's Markdown, as the page shows it: `code` stays code,
// a link to a web address stays a link, and a link within the repository
// keeps only its text.
function inline(markdown: string): ReactNode[] {
  return markdown.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((part, index) => {
    const key = `${index}-${part}`;
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={key} className="font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link?.[1] !== undefined && link[2] !== undefined) {
      return link[2].startsWith("https://") ? (
        <a key={key} href={link[2]} className="underline">
          {link[1]}
        </a>
      ) : (
        link[1]
      );
    }
    return part;
  });
}

export default async function ModPage({ params }: PageProps<"/mods/[name]">) {
  const { name } = await params;
  const mods = getMods();
  const mod = mods.find((m) => m.name === name);
  if (mod === undefined) {
    notFound();
  }

  // Set at build by next.config.ts, so the page stays fully prerendered.
  const image = readModImageViews(process.env.MOD_IMAGES)[mod.name];
  const others = mods.filter((m) => m.name !== mod.name);
  const pageUrl = new URL(`/mods/${mod.name}`, siteUrl).href;
  const words = mod.title.split(" ");
  const lastWord = words.pop();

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
              name: mod.title,
              description: mod.about,
              url: pageUrl,
              applicationCategory: "DeveloperApplication",
              applicationSubCategory: "Claude Code mod",
              operatingSystem: "macOS, Windows, Linux",
              softwareVersion: mod.version,
              license: `https://spdx.org/licenses/${mod.license}.html`,
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
              author: {
                "@type": "Organization",
                name: "Tartiner Labs",
                url: "https://tartinerlabs.com",
              },
              installUrl: `${pageUrl}#install`,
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
                  name: "Mods",
                  item: new URL("/mods", siteUrl).href,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: mod.title,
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
            href="/mods"
            className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft size={16} aria-hidden="true" /> All mods
          </Link>
          <div className="flex flex-col gap-3">
            <code className="type-path text-muted">/mods/{mod.name}</code>
            <h1 className="type-display m-0">
              {words.length > 0 ? `${words.join(" ")} ` : null}
              <span className="smear">{lastWord}.</span>
            </h1>
          </div>
          <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
            {mod.about}
          </p>
          <ul
            aria-label="About this mod"
            className="type-path m-0 flex list-none flex-wrap gap-2 p-0"
          >
            <li className="rounded-full bg-surface px-3.5 py-2">
              v{mod.version}
            </li>
            <li className="rounded-full bg-surface px-3.5 py-2">
              Claude Code only
            </li>
            {mod.places.map((place) => (
              <li key={place} className="flex">
                <Chip
                  variant="soft"
                  color={place === "Terminal" ? "accent" : "success"}
                  className="px-3.5 py-2"
                >
                  {place}
                </Chip>
              </li>
            ))}
            <li className="rounded-full bg-surface px-3.5 py-2">
              {mod.license} licence
            </li>
          </ul>
        </div>

        <ModInstall mod={mod.name} commands={modInstallCommands(mod.name)} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-start gap-12">
        <section aria-labelledby="does-heading" className="flex flex-col gap-5">
          <h2 id="does-heading" className="type-heading m-0">
            What it does.
          </h2>
          <p className="m-0 text-[1.0625rem] leading-relaxed text-muted">
            {inline(mod.details)}
          </p>
          <a
            href={mod.notesUrl}
            className="link-mark type-cta self-start inline-flex items-center gap-1"
          >
            Read the full notes on GitHub{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </section>

        <div className="flex flex-col gap-10">
          {image === undefined ? null : (
            <figure className="m-0 overflow-hidden rounded-[22px] bg-surface">
              <Image
                src={image.url}
                alt={image.alt}
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 580px, 100vw"
                className="aspect-[3/2] h-auto w-full object-cover"
              />
            </figure>
          )}

          {mod.example === null ? null : (
            <section
              aria-labelledby="see-heading"
              className="flex flex-col gap-4"
            >
              <h2 id="see-heading" className="type-path m-0 text-muted">
                /what-you-see
              </h2>
              <pre className="install-panel m-0 overflow-x-auto rounded-[22px] p-6 font-mono text-[0.8125rem] leading-[1.8]">
                {mod.example}
              </pre>
            </section>
          )}

          <section
            aria-labelledby="shows-heading"
            className="flex flex-col gap-4"
          >
            <h2 id="shows-heading" className="type-path m-0 text-muted">
              /where-it-shows
            </h2>
            <ul className="type-path m-0 flex list-none flex-wrap gap-2 p-0">
              {mod.shows.map((place) => (
                <li key={place} className="rounded-full bg-surface px-3.5 py-2">
                  {place}
                </li>
              ))}
            </ul>
          </section>

          {mod.settings.length === 0 ? null : (
            <section
              aria-labelledby="settings-heading"
              className="flex flex-col gap-4"
            >
              <h2 id="settings-heading" className="type-path m-0 text-muted">
                /settings
              </h2>
              <dl className="m-0 flex flex-col border-b border-border">
                {mod.settings.map((setting) => (
                  <div
                    key={setting.key}
                    className="grid gap-x-4 gap-y-2 border-t border-border py-4 md:grid-cols-[160px_minmax(0,1fr)]"
                  >
                    <dt className="font-semibold">{setting.title}</dt>
                    <dd className="m-0 flex flex-col gap-2">
                      <span className="text-base leading-normal text-muted">
                        {inline(setting.description)}
                      </span>
                      {setting.options.length === 0 ? (
                        <span className="type-nav text-xs text-muted">
                          {setting.default === ""
                            ? "Empty by default"
                            : `Default: ${setting.default}`}
                        </span>
                      ) : (
                        <ul className="type-nav m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
                          {setting.options.map((option) => (
                            <li
                              key={option}
                              className={
                                option === setting.default
                                  ? "rounded-full bg-ink px-2.5 py-1 text-ink-foreground"
                                  : "rounded-full bg-surface px-2.5 py-1"
                              }
                            >
                              {option}
                              {option === setting.default ? " · default" : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      <section aria-labelledby="others-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="others-heading" className="type-heading m-0">
            Other mods.
          </h2>
          <Link
            href="/mods"
            className="link-mark type-cta inline-flex items-center gap-1"
          >
            See all {mods.length} mods{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3 p-0">
          {others.map((other) => (
            <li key={other.name}>
              <Link
                href={`/mods/${other.name}`}
                className="flex h-full flex-col gap-1.5 rounded-[18px] bg-surface p-[18px] shadow-field transition-colors hover:bg-surface-secondary"
              >
                <span className="type-nav text-muted">{other.name}</span>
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
