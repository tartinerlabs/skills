import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { InfoPage as InfoPageContent } from "@/lib/pages";

// The About, Contact and Privacy pages share this layout; their text is in
// lib/pages.ts.
export function InfoPage({ page }: { page: InfoPageContent }) {
  const words = page.title.split(" ");
  const lastWord = words.pop();
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-10 px-[clamp(20px,4vw,56px)] pt-10 pb-18"
    >
      <div className="flex flex-col gap-6">
        <Link
          href="/"
          className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft size={16} aria-hidden="true" /> All skills
        </Link>
        <h1 className="type-display-sm m-0">
          {words.join(" ")} <span className="smear">{lastWord}.</span>
        </h1>
      </div>
      {page.sections.map((section) => (
        <section
          key={section.heading}
          className="flex max-w-[720px] flex-col gap-3 border-b border-border pb-[18px]"
        >
          <h2 className="m-0 text-2xl font-semibold tracking-[-0.03em]">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="m-0 leading-normal text-muted">
              {paragraph}
            </p>
          ))}
          {section.links === undefined ? null : (
            <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
              {section.links.map((link) => (
                <li key={link.href}>
                  <a
                    className="link-mark type-cta inline-flex items-center gap-1"
                    href={link.href}
                  >
                    {link.label} <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
