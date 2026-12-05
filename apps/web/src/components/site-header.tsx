import Link from "next/link";
import { RepoStats } from "@/components/repo-stats";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 px-[clamp(20px,4vw,56px)] pt-6">
      <Link href="/" className="type-brand flex items-center gap-2.5">
        <svg
          width="24"
          height="24"
          viewBox="0 0 100 100"
          fill="currentColor"
          aria-hidden="true"
        >
          <polygon points="8,10 92,20 92,32 8,38" />
          <rect x="40" y="28" width="20" height="62" />
        </svg>
        Tartiner Labs
        <span className="type-nav text-muted">/skills</span>
      </Link>
      <div className="flex flex-wrap items-center gap-5">
        <SiteNav />
        <RepoStats />
        <ThemeToggle />
      </div>
    </header>
  );
}
