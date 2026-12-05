"use client";

import { ArrowUpRight, Star } from "lucide-react";
import { useMetrics } from "@/lib/use-metrics";

const repoUrl = "https://github.com/tartinerlabs/skills";

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// The GitHub link, with the star count and latest release once they load.
export function RepoStats() {
  const repo = useMetrics()?.repo ?? null;
  const stars = repo?.stars ?? null;
  const release = repo?.release ?? null;

  return (
    <div className="type-nav flex items-center gap-4 text-muted">
      <a
        href={repoUrl}
        className="inline-flex items-center gap-1 py-1 hover:text-foreground"
      >
        /github
        {stars === null ? null : (
          <>
            <span aria-hidden="true" className="inline-flex items-center gap-1">
              <Star size={16} fill="currentColor" /> {compact.format(stars)}
            </span>
            <span className="sr-only">
              , {stars.toLocaleString("en")} stars
            </span>
          </>
        )}{" "}
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
      {release === null ? null : (
        <a
          href={`${repoUrl}/releases/tag/${release}`}
          className="inline-block py-1 hover:text-foreground"
        >
          <span aria-hidden="true">/release </span>
          <span className="sr-only">Latest release </span>
          {release}
        </a>
      )}
    </div>
  );
}
