"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Skills", matches: ["/", "/skills"] },
  { href: "/plugins", label: "Plugins", matches: ["/plugins"] },
  { href: "/mods", label: "Mods", matches: ["/mods"] },
];

function isCurrent(pathname: string, matches: string[]) {
  return matches.some((match) =>
    match === "/"
      ? pathname === "/"
      : pathname === match || pathname.startsWith(`${match}/`),
  );
}

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-5">
      {links.map(({ href, label, matches }) => {
        const current = isCurrent(pathname, matches);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={
              current
                ? "type-cta inline-flex min-h-11 items-center border-accent border-b-2 text-foreground"
                : "type-cta inline-flex min-h-11 items-center text-muted hover:text-foreground"
            }
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
