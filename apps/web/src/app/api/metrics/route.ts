import { getVercelOidcToken } from "@vercel/oidc";
import { cacheLife } from "next/cache";
import {
  hasMore,
  type InstallCounts,
  type Metrics,
  type RepoStats,
  toInstallCounts,
  toRelease,
} from "@/lib/metrics";

// The pages are prerendered from the skill files at build time, so the counts
// load in the browser from here rather than re-rendering those pages. Install
// counts move slowly, so they refresh daily; GitHub refreshes hourly so a new
// release shows soon after it ships. A missing token or a failed request gives
// no counts or no repository stats. A failure is retried after 15 minutes:
// soon enough that one bad request doesn't hide the numbers for long, and
// slow enough not to keep spending a rate limit that has run out.

const source = "tartinerlabs/skills";
const timeout = 5000;
const failure = { stale: 300, revalidate: 900, expire: 3600 };

// skills.sh requires the Vercel OIDC token, which only a Vercel deployment (or
// a local `vercel env pull`) has; anywhere else this returns no counts.
async function getInstallCounts(): Promise<InstallCounts> {
  "use cache";

  if (
    process.env.VERCEL === undefined &&
    process.env.VERCEL_OIDC_TOKEN === undefined
  ) {
    cacheLife("hours");
    return {};
  }
  try {
    const token = await getVercelOidcToken();
    const counts: InstallCounts = {};
    // The repository lists a few dozen skills; the cap only guards the loop.
    for (let page = 0; page < 10; page++) {
      const url = `https://skills.sh/api/v1/skills?source=${source}&per_page=500&page=${page}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) {
        cacheLife(failure);
        return {};
      }
      const body: unknown = await response.json();
      for (const [name, installs] of Object.entries(toInstallCounts(body))) {
        counts[name] = (counts[name] ?? 0) + installs;
      }
      if (!hasMore(body)) {
        break;
      }
    }
    cacheLife("days");
    return counts;
  } catch {
    cacheLife(failure);
    return {};
  }
}

// Without a token the GitHub API allows 60 requests an hour per IP address,
// and build machines and functions share theirs, so an optional GITHUB_TOKEN
// raises the limit.
async function github(path: string): Promise<unknown> {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(
    `https://api.github.com/repos/${source}${path}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(timeout),
    },
  );
  return response.ok ? response.json() : null;
}

async function getRepoStats(): Promise<RepoStats | null> {
  "use cache";

  try {
    const [repo, releases] = await Promise.all([
      github(""),
      github("/releases?per_page=20"),
    ]);
    const stars =
      repo !== null &&
      typeof repo === "object" &&
      "stargazers_count" in repo &&
      typeof repo.stargazers_count === "number"
        ? repo.stargazers_count
        : null;
    const release = toRelease(releases);
    if (stars === null || release === null) {
      cacheLife(failure);
    } else {
      cacheLife("hours");
    }
    return stars === null && release === null ? null : { stars, release };
  } catch {
    cacheLife(failure);
    return null;
  }
}

export async function GET() {
  const [installs, repo] = await Promise.all([
    getInstallCounts(),
    getRepoStats(),
  ]);
  return Response.json({ installs, repo } satisfies Metrics);
}
