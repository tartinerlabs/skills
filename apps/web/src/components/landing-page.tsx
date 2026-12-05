import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Answer } from "@/components/answer";
import { JsonLd } from "@/components/json-ld";
import {
  type Landing,
  landingInstall,
  landingIntro,
  landingQuestions,
  landingSkills,
  landings,
} from "@/lib/landing";
import { siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// A guide page for one audience or goal: what its skills do, how to install
// them, and the questions that reader asks.
export function LandingPage({ landing }: { landing: Landing }) {
  const all = getSkills();
  const skills = landingSkills(landing, all);
  const install = landingInstall(skills);
  const questions = landingQuestions(landing, skills);
  const pageUrl = new URL(landing.path, siteUrl).href;
  const others = landings
    .filter((other) => other.path !== landing.path)
    .map((other) => ({ ...other, count: landingSkills(other, all).length }));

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
              name: `${landing.lead} ${landing.word}`,
              description: landingIntro(landing, skills.length),
              url: pageUrl,
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: skills.length,
                itemListElement: skills.map((skill, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: skill.title,
                  url: new URL(`/skills/${skill.name}`, siteUrl).href,
                })),
              },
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
                {
                  "@type": "ListItem",
                  position: 2,
                  name: landing.label,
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
            <ArrowLeft size={16} aria-hidden="true" /> All skills
          </Link>
          <div className="flex flex-col gap-3">
            <code className="type-path text-muted">{landing.path}</code>
            <h1 className="type-display m-0">
              {landing.lead} <span className="smear">{landing.word}.</span>
            </h1>
          </div>
          <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
            {landingIntro(landing, skills.length)}
          </p>
        </div>

        <section
          aria-labelledby="install-heading"
          className="install-panel flex flex-col gap-[18px] rounded-[28px] p-7"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="install-heading"
              className="m-0 text-[1.75rem] font-bold tracking-[-0.04em]"
            >
              Install
            </h2>
            <span className="type-path text-muted">
              /claude-code · {pad(skills.length)} skills
            </span>
          </div>
          <p className="m-0 text-[0.9375rem] leading-normal">
            Run these in a terminal to add every skill on this page to Claude
            Code:
          </p>
          <code className="rounded-2xl bg-default px-4 py-3 font-mono text-[0.8125rem] leading-[1.8] break-all whitespace-pre-wrap">
            {install.join("\n")}
          </code>
          <p className="m-0 text-sm leading-normal text-muted">
            Using the Claude app, Codex, Cursor or another agent? Each skill’s
            page has its steps.
          </p>
        </section>
      </div>

      <section aria-labelledby="skills-heading" className="flex flex-col gap-5">
        <h2 id="skills-heading" className="type-heading m-0">
          What they do. <span className="text-muted">One skill per task.</span>
        </h2>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-3.5 p-0">
          {skills.map((skill, index) => (
            <li key={skill.name}>
              <Link
                href={`/skills/${skill.name}`}
                className="flex h-full flex-col gap-3 rounded-[22px] bg-surface p-6 shadow-field transition-colors hover:bg-surface-secondary"
              >
                <span aria-hidden="true" className="type-number">
                  {pad(index + 1)}
                </span>
                <span className="text-2xl font-semibold tracking-[-0.03em]">
                  {skill.title}
                </span>
                <span className="text-[0.9375rem] leading-normal text-muted">
                  {skill.shortDescription}
                </span>
                <span className="type-path mt-auto text-muted">
                  {skill.command}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="questions-heading"
        className="flex flex-col gap-5"
      >
        <h2 id="questions-heading" className="type-heading m-0">
          Common questions.{" "}
          <span className="text-muted">Before you install.</span>
        </h2>
        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] gap-x-12 gap-y-5">
          {questions.map(({ question, answer }) => (
            <div
              key={question}
              className="flex flex-col gap-1.5 border-b border-border pb-[18px]"
            >
              <dt className="text-2xl font-semibold tracking-[-0.03em]">
                {question}
              </dt>
              <dd className="m-0 text-[0.9375rem] leading-normal text-muted">
                <Answer text={answer} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <LandingLinks
        heading="Looking for something else?"
        aside="Browse by role or goal."
        items={others}
      />
    </main>
  );
}

type LandingLinksProps = {
  heading: string;
  aside: string;
  items: (Landing & { count: number })[];
};

// Links to the guide pages, for the foot of a guide page and the home page.
export function LandingLinks({ heading, aside, items }: LandingLinksProps) {
  return (
    <nav aria-labelledby="guides-heading" className="flex flex-col gap-5">
      <h2 id="guides-heading" className="type-heading m-0">
        {heading} <span className="text-muted">{aside}</span>
      </h2>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {items.map((item) => (
          <li key={item.path}>
            <Link
              href={item.path}
              className="type-path flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 shadow-field transition-colors hover:bg-surface-secondary"
            >
              {item.label}
              <span className="text-muted">{pad(item.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
