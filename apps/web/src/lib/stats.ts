import { channelIds, channels } from "./channels";
import type { CopyCounts, InstallCounts } from "./metrics";

// What the stats page and the home page's summary work out from the counts
// app/api/metrics serves: totals and rankings, biggest first.

export type StatsSkill = { name: string; title: string; collection: string };

export type StatsPlugin = { name: string; title: string };

export type Ranked = { name: string; label: string; count: number };

function ranked(rows: Ranked[]): Ranked[] {
  return rows.sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, "en"),
  );
}

export function totalInstalls(installs: InstallCounts): number {
  return Object.values(installs).reduce((sum, count) => sum + count, 0);
}

export function rankSkills(
  skills: StatsSkill[],
  installs: InstallCounts,
): Ranked[] {
  return ranked(
    skills.map((skill) => ({
      name: skill.name,
      label: skill.title,
      count: installs[skill.name] ?? 0,
    })),
  );
}

export function installsByPlugin(
  plugins: StatsPlugin[],
  skills: StatsSkill[],
  installs: InstallCounts,
): Ranked[] {
  return ranked(
    plugins.map((plugin) => ({
      name: plugin.name,
      label: plugin.title,
      count: skills
        .filter((skill) => skill.collection === plugin.name)
        .reduce((sum, skill) => sum + (installs[skill.name] ?? 0), 0),
    })),
  );
}

// Every agent the site has install steps for, including those nobody has
// copied for yet.
export function copiesByAgent(copies: CopyCounts): Ranked[] {
  return ranked(
    channelIds.map((id) => ({
      name: id,
      label: channels[id].label,
      count: Object.values(copies).reduce(
        (sum, bySkill) => sum + (bySkill[id] ?? 0),
        0,
      ),
    })),
  );
}
