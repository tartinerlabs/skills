import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { getMods, modInstallCommands, modsLead, modsScope } from "@/lib/mods";
import { siteUrl } from "@/lib/site";

// The mods are read from the repository at build time, so the whole page has
// to come from the prerender.
export const ensureStatic = "navigation";

export const metadata: Metadata = {
  title: "Mods for Claude Code",
  description:
    "Free mods for Claude Code: usage limits, git status and deploys above the prompt, toasts when work finishes, and guards on risky commands.",
  alternates: {
    canonical: "/mods",
    types: { "text/markdown": "/mods.md" },
  },
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default function ModsPage() {
  const mods = getMods();
  const pageUrl = new URL("/mods", siteUrl).href;
  const [version] = mods.map((mod) => mod.version);
  const commands = modInstallCommands("<mod>");

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-12 px-[clamp(20px,4vw,56px)] pt-10 pb-24"
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              name: "Mods for Claude Code",
              description: modsLead,
              url: pageUrl,
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: mods.length,
                itemListElement: mods.map((mod, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: mod.title,
                  url: new URL(`/mods/${mod.name}`, siteUrl).href,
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
                  name: "Mods",
                  item: pageUrl,
                },
              ],
            },
          ],
        }}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-end gap-12">
        <div className="flex flex-col gap-5">
          <code className="type-path text-muted">
            /mods · {pad(mods.length)} mods
            {version === undefined ? null : ` · v${version}`}
          </code>
          <h1 className="type-display-sm m-0">
            Small <span className="smear">mods</span> for Claude Code.
          </h1>
          <p className="m-0 max-w-[620px] text-[1.3125rem] leading-normal text-muted">
            {modsLead}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 rounded-[22px] border border-border bg-surface px-6 py-5">
          <h2 className="m-0 text-[1.0625rem] font-semibold">
            Claude Code only
          </h2>
          <p className="m-0 text-[0.9375rem] leading-normal text-muted">
            {modsScope}
          </p>
        </div>
      </div>

      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-3 p-0">
        {mods.map((mod) => (
          <li key={mod.name}>
            <Link
              href={`/mods/${mod.name}`}
              className="flex h-full flex-col gap-2.5 rounded-[22px] bg-surface p-[22px] shadow-field transition-colors hover:bg-surface-secondary"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold tracking-[-0.02em]">
                  {mod.title}
                </span>
                <span aria-hidden="true" className="text-muted">
                  →
                </span>
              </span>
              <span className="text-[0.9375rem] leading-normal text-muted">
                {mod.summary}
              </span>
              <span className="type-nav flex flex-wrap gap-1.5 pt-0.5 text-xs text-muted">
                {mod.shows.map((place) => (
                  <span
                    key={place}
                    className="rounded-full bg-surface-secondary px-2.5 py-1"
                  >
                    {place}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section
        aria-labelledby="install-heading"
        className="flex flex-col gap-3 rounded-[22px] border border-border bg-surface p-7"
      >
        <h2
          id="install-heading"
          className="m-0 text-xl font-semibold tracking-[-0.02em]"
        >
          Installing a mod
        </h2>
        <p className="m-0 text-base leading-normal text-muted">
          Add the marketplace once, then install each mod by name. Every mod’s
          page has its own command.
        </p>
        <pre className="m-0 overflow-x-auto rounded-2xl bg-default px-4 py-3 font-mono text-[0.8125rem] leading-[1.8]">
          {commands.join("\n")}
        </pre>
      </section>
    </main>
  );
}
