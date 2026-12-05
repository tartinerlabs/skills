import { getToken } from "@vercel/connect";
import { getVercelOidcToken } from "@vercel/oidc";
import { cacheLife, cacheTag } from "next/cache";
import { json } from "@/lib/api";
import { github } from "@/lib/github";
import {
  type CopyCounts,
  hasMore,
  type InstallCounts,
  type Metrics,
  type RepoStats,
  toCopyCounts,
  toInstallCounts,
  toRelease,
  toWeeklyCopies,
  type WeekCopies,
} from "@/lib/metrics";

// The pages are prerendered from the skill files at build time, so the counts
// load in the browser from here rather than re-rendering those pages. The
// counts and stars move slowly, so every source keeps Next's `max` profile and
// refreshes monthly, or with the next deployment. The GitHub stats carry the
// `github` tag, which /api/revalidate clears when GitHub reports a release, so
// a new release shows as soon as it ships. A missing token gives no counts;
// a failed request gives no counts or no repository stats and logs a warning
// naming the source. A failure is cached like a success, so it lasts until
// the next deployment (or, for the GitHub stats, the next release) rather than
// spending a rate limit that may have run out.

const source = "tartinerlabs/skills";
const timeout = 5000;

// Local development has no PostHog key, so the copy charts get made-up
// numbers there instead of staying hidden.
const mockCopies: CopyCounts = {
  commit: { "claude-code": 212, codex: 64, cursor: 41, "skills-sh": 88 },
  security: { "claude-code": 131, "claude-app": 57, opencode: 23 },
  setup: { "claude-code": 96, cursor: 38, antigravity: 12, "skills-sh": 45 },
};
const mockWeekly: WeekCopies[] = [
  18, 24, 21, 33, 40, 37, 52, 61, 58, 74, 83, 97,
].map((copies, index) => ({
  week: new Date(Date.UTC(2026, 8, 13 + index * 7)).toISOString().slice(0, 10),
  copies,
}));

// skills.sh requires the Vercel OIDC token, which only a Vercel deployment (or
// a local `vercel env pull`) has; anywhere else `getVercelOidcToken()` throws
// and this returns no counts.
async function getInstallCounts(): Promise<InstallCounts> {
  "use cache";
  cacheLife("max");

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
        console.warn(`skills.sh install counts: HTTP ${response.status}`);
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
  } catch (error) {
    console.warn("skills.sh install counts:", error);
    return {};
  }
}

// Reading events back takes a PostHog personal API key with the query:read
// scope, which stays on the server; without one this returns no copies. The
// explicit LIMIT lifts HogQL's default of 100 rows, fewer than one row per
// skill and agent.
async function getCopyCounts(): Promise<CopyCounts> {
  "use cache";
  cacheLife("max");

  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) {
    return process.env.NODE_ENV === "development" ? mockCopies : {};
  }
  const host = process.env.POSTHOG_API_HOST || "https://us.posthog.com";
  try {
    const response = await fetch(`${host}/api/projects/${project}/query/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query:
            "SELECT properties.skill, properties.channel, count() FROM events WHERE event = 'install_command_copied' GROUP BY properties.skill, properties.channel LIMIT 1000",
        },
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) {
      console.warn(`PostHog copy counts: HTTP ${response.status}`);
      return {};
    }
    return toCopyCounts(await response.json());
  } catch (error) {
    console.warn("PostHog copy counts:", error);
    return {};
  }
}

// Copies of any install steps (skills, plugins and mods alike) in each of the
// last twelve full weeks. The week still running is left out, so the last
// point never reads as a drop.
async function getWeeklyCopies(): Promise<WeekCopies[]> {
  "use cache";
  cacheLife("max");

  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) {
    return process.env.NODE_ENV === "development" ? mockWeekly : [];
  }
  const host = process.env.POSTHOG_API_HOST || "https://us.posthog.com";
  try {
    const response = await fetch(`${host}/api/projects/${project}/query/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query:
            "SELECT toString(toDate(toStartOfWeek(timestamp))) AS week, count() FROM events WHERE event = 'install_command_copied' AND timestamp >= toStartOfWeek(now()) - INTERVAL 12 WEEK AND timestamp < toStartOfWeek(now()) GROUP BY week ORDER BY week LIMIT 100",
        },
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) {
      console.warn(`PostHog weekly copies: HTTP ${response.status}`);
      return [];
    }
    return toWeeklyCopies(await response.json());
  } catch (error) {
    console.warn("PostHog weekly copies:", error);
    return [];
  }
}

// The requests carry a short-lived installation token for the `github/skills`
// connector, which Vercel Connect issues against the deployment's OIDC token,
// rather than sharing the 60-an-hour limit for unauthenticated requests.
// Without that token (off Vercel, with no local `vercel env pull`),
// `getToken()` throws and this returns no repository stats.
async function getRepoStats(): Promise<RepoStats | null> {
  "use cache";
  cacheLife("max");
  cacheTag("github");

  try {
    const token = await getToken("github/skills", { subject: { type: "app" } });
    const [repo, releases] = await Promise.all([
      github("", token),
      github("/releases?per_page=20", token),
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
  } catch (error) {
    console.warn("GitHub repository stats:", error);
    return null;
  }
}

export async function GET() {
  const [installs, copies, weekly, repo] = await Promise.all([
    getInstallCounts(),
    getCopyCounts(),
    getWeeklyCopies(),
    getRepoStats(),
  ]);
  return json({ installs, copies, weekly, repo } satisfies Metrics);
}
