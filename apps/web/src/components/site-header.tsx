import Link from "next/link";
import { RepoStats } from "@/components/repo-stats";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 px-[clamp(20px,4vw,56px)] pt-6">
      <Link href="/" className="type-brand flex items-center gap-2">
        <svg
          width="24"
          height="24"
          viewBox="0 0 100 100"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M4.2 21.2L64.6 28.4V37L4.2 41.4ZM27.2 34.2H41.6V78.8H27.2Z" />
          <path
            className="fill-accent"
            d="M95.7 22.7L79.7 80.7A6.5 6.5 0 0 1 67.1 77.3L83.1 19.3A6.5 6.5 0 0 1 95.7 22.7Z"
          />
        </svg>
        Tartiner Labs
        <span className="type-nav text-muted">/skills</span>
      </Link>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <SiteNav />
        {/* Below md the footer's GitHub link stands in for these. */}
        <div className="hidden md:contents">
          <RepoStats />
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
