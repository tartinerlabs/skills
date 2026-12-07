import { collections } from "@repo/catalog";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Answer } from "@/components/answer";
import { InstallCount } from "@/components/install-count";
import { InstallPanel } from "@/components/install-panel";
import { JsonLd } from "@/components/json-ld";
import { findLanding, type Landing } from "@/lib/landing";
import { getImages } from "@/lib/mods";
import { skillQuestions } from "@/lib/questions";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// Every skill page comes from the prerender: the skill files are read at
// build time and are not part of the deployed server.
export const ensureStatic = "navigation";

// The whole page depends on the skill name, so there is no shared App Shell
// worth prefetching across skills; let navigations here block.
export const instant = false;

export function generateStaticParams() {
  return collections.flatMap((collection) =>
    collection.skills.map(({ name }) => ({ name })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/skills/[name]">): Promise<Metadata> {
  const { name } = await params;
  if (
    !collections.some((collection) =>
      collection.skills.some((skill) => skill.name === name),
    )
  ) {
    return {};
  }
  const skill = getSkills().find((s) => s.name === name);
  if (skill === undefined) {
    return {};
  }
  return {
    // What people search for: the task, then the agents it works in.
    title: {
      absolute: `${skill.title} · skill for Claude Code, Codex and Cursor`,
    },
    description: `${skill.about} Free ${skill.command} skill for Claude Code, Codex, Cursor and other AI agents.`,
    alternates: {
      canonical: `/skills/${skill.name}`,
      types: { "text/markdown": `/skills/${skill.name}.md` },
    },
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default async function SkillPage({
  params,
}: PageProps<"/skills/[name]">) {
  const { name } = await params;
  // Unknown names stop here, before anything reads the skill files.
  if (
    !collections.some((collection) =>
      collection.skills.some((skill) => skill.name === name),
    )
  ) {
    notFound();
  }
  const skills = getSkills();
  const skill = skills.find((s) => s.name === name);
  if (skill === undefined) {
    notFound();
  }

  // A cached read, so the page stays fully prerendered.
  const image = (await getImages("skills"))[skill.name];
  const related = skills.filter(
    (s) => s.collection === skill.collection && s.name !== skill.name,
  );
  const collectionSize = related.length + 1;
  const words = skill.title.split(" ");
  const lastWord = words.pop();
  const releaseUrl = `https://github.com/${skill.source}/releases/tag/v${skill.version}`;
  const pageUrl = new URL(`/skills/${skill.name}`, siteUrl).href;
  const questions = skillQuestions(skill);
  // The guide pages that list this skill: its goal, then its audiences.
  const goalGuide = findLanding("goal", skill.goal);
  const guides = [
    goalGuide,
    ...skill.audience.map((audience) => findLanding("audience", audience)),
  ].filter((guide): guide is Landing => guide !== undefined);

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
              name: `${skill.title} (${skill.command})`,
              description: skill.about,
              url: pageUrl,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "macOS, Windows, Linux",
              softwareVersion: skill.version,
              license: `https://spdx.org/licenses/${skill.license}.html`,
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
              author: {
                "@type": "Organization",
                name: skill.author,
                url: "https://tartinerlabs.com",
              },
              installUrl: `${pageUrl}#install`,
            },
            {
              "@type": "FAQPage",
              mainEntity: questions.map(({ question, answer }) => ({
                "@type": "Question",
                name: question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: answer.replaceAll("`", ""),
                },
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
                ...(goalGuide === undefined
                  ? []
                  : [
                      {
                        "@type": "ListItem",
                        position: 2,
                        name: goalGuide.label,
                        item: new URL(goalGuide.path, siteUrl).href,
                      },
                    ]),
                {
                  "@type": "ListItem",
                  position: goalGuide === undefined ? 2 : 3,
                  name: skill.title,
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
            href="/"
            className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft /> All skills
          </Link>
          <div className="flex flex-col gap-3">
            <code className="type-path text-muted">{skill.command}</code>
            <h1 className="type-display m-0">
              {words.length > 0 ? `${words.join(" ")} ` : null}
              <span className="smear">{lastWord}.</span>
            </h1>
          </div>
          <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
            {skill.about}
          </p>
          <ul
            aria-label="About this skill"
            className="type-path m-0 flex list-none flex-wrap gap-2 p-0"
          >
            <li className="rounded-full bg-surface px-4 py-2">
              v{skill.version}
            </li>
            <InstallCount skill={skill.name} />
            <li className="rounded-full bg-surface px-4 py-2">
              {skill.license} licence
            </li>
            <li>
              <Link
                href={`/plugins/${skill.collection}`}
                className="flex rounded-full bg-surface px-4 py-2 transition-colors hover:bg-surface-secondary"
              >
                {capitalise(skill.collection)} plugin
              </Link>
            </li>
          </ul>
          {guides.length > 0 ? (
            <nav aria-label="Guides that list this skill">
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {guides.map((guide) => (
                  <li key={guide.path}>
                    <Link
                      href={guide.path}
                      className="type-path flex min-h-11 items-center rounded-full bg-surface px-4 shadow-field transition-colors hover:bg-surface-secondary"
                    >
                      {guide.label}
                      <ArrowRight className="ms-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>

        <InstallPanel
          collection={skill.collection}
          skill={skill.name}
          collectionSize={collectionSize}
        />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-start gap-12">
        {skill.rules.length > 0 ? (
          <section
            aria-labelledby="rules-heading"
            className="flex flex-col gap-5"
          >
            <h2 id="rules-heading" className="type-path m-0 text-muted">
              /what-it-covers · {pad(skill.rules.length)}{" "}
              {skill.rules.length === 1 ? "rule" : "rules"}
            </h2>
            <ol className="m-0 flex list-none flex-col gap-5 p-0">
              {skill.rules.map((rule, index) => (
                <li
                  key={rule.name}
                  className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-4 border-b border-border pb-5"
                >
                  <span aria-hidden="true" className="type-number">
                    {pad(index + 1)}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-2xl font-semibold tracking-[-0.03em]">
                      {rule.title}
                    </span>
                    {rule.summary === null ? null : (
                      <span className="text-[0.9375rem] leading-normal text-muted">
                        {rule.summary}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <div className="flex flex-col gap-12">
          {image === undefined ? null : (
            <figure className="m-0 overflow-hidden rounded-3xl bg-surface">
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

          {skill.sampleOutput === null ? null : (
            <section
              aria-labelledby="sample-heading"
              className="flex flex-col gap-5"
            >
              <h2 id="sample-heading" className="type-path m-0 text-muted">
                /what-you-see
              </h2>
              <p className="m-0 text-[0.9375rem] text-muted">
                The summary it ends with. The brackets fill in from your
                project.
              </p>
              <pre className="m-0 rotate-[1.5deg] rounded-3xl bg-surface p-6 font-mono text-[0.8125rem] leading-[1.8] whitespace-pre-wrap shadow-[0_30px_60px_-34px_oklch(0.3_0.04_245/0.45)]">
                {skill.sampleOutput}
              </pre>
            </section>
          )}

          <section
            aria-labelledby="changelog-heading"
            className="flex flex-col gap-5"
          >
            <h2 id="changelog-heading" className="type-path m-0 text-muted">
              /changelog
            </h2>
            <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-4 border-b border-border pb-5">
              <span className="type-index text-muted">v{skill.version}</span>
              <a
                className="link-mark type-cta inline-flex items-center gap-1 justify-self-start"
                href={releaseUrl}
              >
                What changed in this release <ArrowRight />
              </a>
            </div>
          </section>
        </div>
      </div>

      <section
        aria-labelledby="questions-heading"
        className="flex flex-col gap-5"
      >
        <h2 id="questions-heading" className="type-heading m-0">
          Common questions.{" "}
          <span className="text-muted">Before you install.</span>
        </h2>
        {/* Closed until asked for: most answers restate the page above. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-start gap-x-12 border-t border-border">
          {questions.map(({ question, answer }) => (
            <details key={question} className="group border-b border-border">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-xl font-semibold tracking-[-0.02em] [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-transform group-open:rotate-45"
                />
              </summary>
              <p className="m-0 pb-5 text-[0.9375rem] leading-normal text-muted">
                <Answer text={answer} />
              </p>
            </details>
          ))}
        </div>
      </section>

      {related.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="related-heading" className="type-heading m-0">
              Installs with it.{" "}
              <span className="text-muted">
                The rest of {capitalise(skill.collection)}.
              </span>
            </h2>
            <Link
              href="/"
              className="link-mark type-cta inline-flex items-center gap-1"
            >
              See all {skills.length} skills <ArrowRight />
            </Link>
          </div>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3 p-0">
            {related.map((other) => (
              <li key={other.name}>
                <Link
                  href={`/skills/${other.name}`}
                  className="flex h-full flex-col gap-1 rounded-3xl bg-surface p-5 shadow-surface transition-colors hover:bg-surface-secondary"
                >
                  <span className="type-nav text-muted">{other.command}</span>
                  <span className="text-lg font-semibold tracking-[-0.02em]">
                    {other.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
