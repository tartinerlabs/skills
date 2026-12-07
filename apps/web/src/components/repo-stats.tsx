"use client";

import { ArrowUpRight, Star } from "lucide-react";
import { useMetrics } from "@/lib/use-metrics";

export const repoUrl = "https://github.com/tartinerlabs/skills";

// A star count below this says little, so the figure waits for it.
export const minStarsShown = 50;

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const star =
  "transition-colors group-hover:fill-accent group-hover:text-accent";

// A quiet ask to star the repository, for the moment after a copy.
export function StarAsk() {
  return (
    <p className="m-0 text-sm leading-normal text-muted">
      Useful?{" "}
      <a
        href={repoUrl}
        className="group inline-flex items-center gap-1 text-foreground"
      >
        <Star className={star} /> Star it on GitHub <ArrowUpRight />
      </a>
    </p>
  );
}

// The GitHub link and latest release once they load. Below the threshold the
// link asks for a star; past it, it becomes a pill that leads with the count.
export function RepoStats() {
  const repo = useMetrics()?.repo ?? null;
  const stars =
    repo?.stars == null || repo.stars < minStarsShown ? null : repo.stars;
  const release = repo?.release ?? null;

  return (
    <div className="type-nav flex items-center gap-4 text-muted">
      {stars === null ? (
        <a
          href={repoUrl}
          className="group inline-flex items-center gap-1 py-1 hover:text-foreground"
        >
          <Star className={star} />
          <span aria-hidden="true">/star</span>
          <span className="sr-only">Star on GitHub</span>
          <ArrowUpRight />
        </a>
      ) : (
        <a
          href={repoUrl}
          className="inline-flex min-h-8 items-center gap-2 rounded-full bg-surface px-3 text-foreground shadow-field"
        >
          /github
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 font-bold"
          >
            <Star fill="currentColor" className="text-accent" />{" "}
            {compact.format(stars)}
          </span>
          <span className="sr-only">, {stars.toLocaleString("en")} stars</span>{" "}
          <ArrowUpRight />
        </a>
      )}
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
