import Link from "next/link";
import { isSponsorPageOpen } from "@/lib/sponsor";

// Links to the stats and to the pages that say who runs the site, on every
// page.
export async function SiteFooter() {
  const sponsorPageOpen = await isSponsorPageOpen();
  return (
    <footer className="mx-auto w-full max-w-[1320px] px-[clamp(20px,4vw,56px)] pb-8">
      <nav
        aria-label="About this site"
        className="type-nav flex flex-wrap gap-x-5 gap-y-2 text-muted"
      >
        <Link href="/stats" className="hover:text-foreground">
          Stats
        </Link>
        <Link href="/about" className="hover:text-foreground">
          About
        </Link>
        <Link href="/contact" className="hover:text-foreground">
          Contact
        </Link>
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        {sponsorPageOpen && (
          <Link href="/sponsor" className="hover:text-foreground">
            Sponsor
          </Link>
        )}
        <a
          href="https://github.com/tartinerlabs"
          className="hover:text-foreground"
        >
          GitHub
        </a>
        <a href="/llms.txt" className="hover:text-foreground">
          llms.txt
        </a>
        <a
          href="https://tartinerlabs.com"
          className="hover:text-foreground sm:ml-auto"
        >
          By Tartiner Labs
        </a>
      </nav>
    </footer>
  );
}
