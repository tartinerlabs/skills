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
// load in the browser from here rather than re-rendering those pages. Both
// sources are cached for an hour, so this route is too. A missing token or a
// failed request gives no counts or no repository stats.

const source = "tartinerlabs/skills";
const timeout = 5000;

// skills.sh takes the Vercel OIDC token, which only a Vercel deployment (or a
// local `vercel env pull`) has; anywhere else this returns no counts.
async function getInstallCounts(): Promise<InstallCounts> {
  "use cache";
  cacheLife("hours");

  if (
    process.env.VERCEL === undefined &&
    process.env.VERCEL_OIDC_TOKEN === undefined
  ) {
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
    return counts;
  } catch {
    return {};
  }
}

async function github(path: string): Promise<unknown> {
  const response = await fetch(
    `https://api.github.com/repos/${source}${path}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(timeout),
    },
  );
  return response.ok ? response.json() : null;
}

// The public GitHub API, without a token: its hourly limit is far above one
// call an hour.
async function getRepoStats(): Promise<RepoStats | null> {
  "use cache";
  cacheLife("hours");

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
    return stars === null && release === null ? null : { stars, release };
  } catch {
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
