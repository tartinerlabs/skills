import {
  type Audience,
  audiences,
  type Goal,
  goals,
  type Origin,
} from "@repo/catalog";
import type { Skill } from "./skills";

// What the home page lists, filters and sorts. Plain data, so the page builds
// it on the server and the interactive list runs on the client.

export type DirectoryItem = {
  name: string;
  title: string;
  description: string;
  command: string;
  goal: Goal;
  audience: Audience[];
  origin: Origin;
  // Lower-cased text that search matches against.
  search: string;
  added: string | null;
  // From skills.sh, filled in on the client once the counts load; null until
  // then, and when they can't load.
  installs: number | null;
};

export const goalLabels: Record<Goal, string> = {
  "review-a-design": "Review a design",
  "launch-an-app": "Launch an app",
  "run-a-business": "Run a business",
  "ship-code-safely": "Ship code safely",
  "keep-code-tidy": "Keep code tidy",
};

export const audienceLabels: Record<Audience, string> = {
  developers: "Developers",
  designers: "Designers",
  founders: "Founders & indie makers",
  "product-managers": "Product managers",
  "team-leads": "Team leads",
};

// The editorial order, picked by hand. It takes turns between the goals, so
// designers, founders, product managers and team leads meet something for
// them early, and no goal comes in one long run. The first few are the home
// page's Featured section; the guides list their skills in this order, and
// the sorts fall back to it on ties.
export const featured = [
  "ux-psychology",
  "commit",
  "idea-validation",
  "apple-featuring",
  "security",
  "accessibility",
  "pricing",
  "link-previews",
  "create-pr",
  "visual-design",
  "monetisation",
  "i18n",
  "testing",
  "logo-design",
  "business-report",
  "video",
  "ai-integration",
  "refactor",
  "proposal",
  "regional-pricing",
  "github-issues",
  "fact-check",
  "deps",
  "setup",
  "sdk-config",
  "update-project",
  "github-actions",
  "xcode-cloud",
  "release",
  "create-branch",
  "clean-branches",
  "project-structure",
  "naming-format",
];

// How many of the first featured skills the Featured section shows.
export const featuredShown = 4;

export const sorts = ["installs", "newest", "a-z"] as const;

export type Sort = (typeof sorts)[number];

export const sortLabels: Record<Sort, string> = {
  installs: "Most installed",
  newest: "Newest",
  "a-z": "A–Z",
};

// Counts below this are too small to help anyone choose, so rows hide them.
export const minInstallsShown = 50;

// Copies are rarer than installs, so they show from a lower count, still above
// the odd test click.
export const minCopiesShown = 10;

export type Filters = {
  query: string;
  goal: Goal | null;
  audience: Audience[];
};

export function toDirectoryItem(skill: Skill): DirectoryItem {
  const search = [
    skill.name,
    skill.title,
    skill.shortDescription,
    skill.description,
    skill.command,
    goalLabels[skill.goal],
    ...skill.audience.map((audience) => audienceLabels[audience]),
  ]
    .join(" ")
    .toLowerCase();
  return {
    name: skill.name,
    title: skill.title,
    description: skill.shortDescription,
    command: skill.command,
    goal: skill.goal,
    audience: skill.audience,
    origin: skill.origin,
    search,
    added: skill.added,
    installs: null,
  };
}

// Small words people type in a request ("review my checkout") that would
// otherwise rule out every skill.
const stopWords = new Set([
  "a",
  "an",
  "and",
  "can",
  "do",
  "for",
  "help",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "our",
  "please",
  "the",
  "this",
  "to",
  "we",
  "with",
  "your",
]);

function matchesQuery(item: DirectoryItem, query: string): boolean {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term !== "" && !stopWords.has(term))
    .every((term) => item.search.includes(term));
}

function matchesGoal(item: DirectoryItem, goal: Goal | null): boolean {
  return goal === null || item.goal === goal;
}

// Picking several audiences shows skills for any of them.
function matchesAudience(item: DirectoryItem, audience: Audience[]): boolean {
  return (
    audience.length === 0 || item.audience.some((a) => audience.includes(a))
  );
}

export function filterItems(
  items: DirectoryItem[],
  filters: Filters,
): DirectoryItem[] {
  return items.filter(
    (item) =>
      matchesQuery(item, filters.query) &&
      matchesGoal(item, filters.goal) &&
      matchesAudience(item, filters.audience),
  );
}

// Each option's count is how many skills match it, given the search and the
// other filter. For a goal that is what picking it would show; audiences
// combine, so picking one more can show more than its own count.
export function goalCounts(
  items: DirectoryItem[],
  filters: Filters,
): Record<Goal, number> {
  const matching = filterItems(items, { ...filters, goal: null });
  return Object.fromEntries(
    goals.map((goal) => [
      goal,
      matching.filter((item) => item.goal === goal).length,
    ]),
  ) as Record<Goal, number>;
}

export function audienceCounts(
  items: DirectoryItem[],
  filters: Filters,
): Record<Audience, number> {
  const matching = filterItems(items, { ...filters, audience: [] });
  return Object.fromEntries(
    audiences.map((audience) => [
      audience,
      matching.filter((item) => item.audience.includes(audience)).length,
    ]),
  ) as Record<Audience, number>;
}

function featuredRank(name: string): number {
  const rank = featured.indexOf(name);
  return rank < 0 ? featured.length : rank;
}

function time(date: string | null): number {
  return date === null ? 0 : Date.parse(date);
}

// Ties, including skills with no installs or date yet, keep the featured order.
export function sortItems(items: DirectoryItem[], sort: Sort): DirectoryItem[] {
  const byFeatured = (a: DirectoryItem, b: DirectoryItem) =>
    featuredRank(a.name) - featuredRank(b.name);
  const compare: Record<Sort, typeof byFeatured> = {
    installs: (a, b) =>
      (b.installs ?? 0) - (a.installs ?? 0) || byFeatured(a, b),
    newest: (a, b) => time(b.added) - time(a.added) || byFeatured(a, b),
    "a-z": (a, b) => a.title.localeCompare(b.title, "en"),
  };
  return [...items].sort(compare[sort]);
}

// "Designers, founders & indie makers": one phrase for a row.
export function audienceText(audience: Audience[]): string {
  return audience
    .map((a, index) =>
      index === 0 ? audienceLabels[a] : audienceLabels[a].toLowerCase(),
    )
    .join(", ");
}
