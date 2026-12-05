import { collections } from "@repo/catalog";
import { type ChannelId, channelIds } from "./channels";

// Install counts from skills.sh, install-command copies from PostHog, and the
// repository's stars and latest release from GitHub, as app/api/metrics serves
// them. Each fails soft: an unexpected
// reply gives no counts or no release, never an error.

export type InstallCounts = Record<string, number>;

export type RepoStats = { stars: number | null; release: string | null };

// Copies of the install steps per skill, then per agent.
export type CopyCounts = Record<string, Partial<Record<ChannelId, number>>>;

export type Metrics = {
  installs: InstallCounts;
  copies: CopyCounts;
  repo: RepoStats | null;
};

const shipped = new Set(
  collections.flatMap((collection) =>
    collection.skills.map((skill) => skill.name),
  ),
);

// skills.sh also lists skills this repository no longer ships, so only the
// ones in the collections table count.
export function toInstallCounts(body: unknown): InstallCounts {
  const data =
    body !== null && typeof body === "object" && "data" in body
      ? body.data
      : null;
  if (!Array.isArray(data)) {
    return {};
  }
  const counts: InstallCounts = {};
  for (const entry of data) {
    if (entry === null || typeof entry !== "object") {
      continue;
    }
    const { slug, installs } = entry as Record<string, unknown>;
    if (
      typeof slug === "string" &&
      shipped.has(slug) &&
      typeof installs === "number" &&
      Number.isFinite(installs)
    ) {
      counts[slug] = (counts[slug] ?? 0) + installs;
    }
  }
  return counts;
}

const channels = new Set<string>(channelIds);

// PostHog answers a HogQL query with one [skill, channel, count] row per
// pair. Only shipped skills and known agents count.
export function toCopyCounts(body: unknown): CopyCounts {
  const rows =
    body !== null && typeof body === "object" && "results" in body
      ? body.results
      : null;
  if (!Array.isArray(rows)) {
    return {};
  }
  const counts: CopyCounts = {};
  for (const row of rows) {
    if (!Array.isArray(row)) {
      continue;
    }
    const [skill, channel, copies] = row as unknown[];
    if (
      typeof skill === "string" &&
      shipped.has(skill) &&
      typeof channel === "string" &&
      channels.has(channel) &&
      typeof copies === "number" &&
      Number.isFinite(copies)
    ) {
      const id = channel as ChannelId;
      const bySkill = counts[skill] ?? {};
      bySkill[id] = (bySkill[id] ?? 0) + copies;
      counts[skill] = bySkill;
    }
  }
  return counts;
}

// Whether skills.sh has another page of the list.
export function hasMore(body: unknown): boolean {
  if (body === null || typeof body !== "object" || !("pagination" in body)) {
    return false;
  }
  const { pagination } = body;
  return (
    pagination !== null &&
    typeof pagination === "object" &&
    "hasMore" in pagination &&
    pagination.hasMore === true
  );
}

// The skills release, not the mods: mods tag their releases `mods-v…`.
export function toRelease(body: unknown): string | null {
  if (!Array.isArray(body)) {
    return null;
  }
  for (const release of body) {
    if (release === null || typeof release !== "object") {
      continue;
    }
    const { tag_name, draft, prerelease } = release as Record<string, unknown>;
    if (
      typeof tag_name === "string" &&
      /^v\d/.test(tag_name) &&
      draft !== true &&
      prerelease !== true
    ) {
      return tag_name;
    }
  }
  return null;
}
