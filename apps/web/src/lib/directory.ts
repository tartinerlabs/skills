import {
  type Audience,
  audiences,
  type Goal,
  goals,
  type Origin,
} from "@repo/catalog";
import {
  type inferParserType,
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  type UrlKeys,
} from "nuqs/server";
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

// The Featured order, picked by hand so designers, founders, product managers
// and team leads find something for them near the top, not only developers.
export const featured = [
  "ux-psychology",
  "commit",
  "accessibility",
  "security",
  "apple-featuring",
  "visual-design",
  "logo-design",
  "create-pr",
  "github-issues",
  "i18n",
  "ai-integration",
  "testing",
  "regional-pricing",
  "deps",
  "refactor",
  "sdk-config",
  "setup",
  "update-project",
  "github-actions",
  "create-branch",
  "clean-branches",
  "project-structure",
  "naming-format",
];

export const sorts = ["featured", "installs", "newest", "a-z"] as const;

export type Sort = (typeof sorts)[number];

export const sortLabels: Record<Sort, string> = {
  featured: "Featured",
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

// The home page keeps its search, filters and sort in the URL, so a filtered
// list can be shared. Values it doesn't know read as the default, and defaults
// stay out of the URL.
export const directoryParsers = {
  query: parseAsString.withDefault(""),
  goal: parseAsStringLiteral(goals),
  audience: parseAsArrayOf(parseAsStringLiteral(audiences)).withDefault([]),
  sort: parseAsStringLiteral(sorts).withDefault("featured"),
};

export const directoryUrlKeys: UrlKeys<typeof directoryParsers> = {
  query: "q",
  audience: "for",
};

export type DirectoryState = inferParserType<typeof directoryParsers>;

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
    featured: byFeatured,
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
