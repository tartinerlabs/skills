import { collections } from "@repo/catalog";
import { channelIds, channels } from "./channels";
import type { Skill } from "./skills";

// The plugins: one per collection in the catalog, each installing all its
// skills in one go. The skills, counts, version and licence come from the
// repo; only the words here are written by hand, in plain language for
// readers who don't write code.

export type Plugin = {
  name: string;
  title: string;
  // What the plugin covers, one sentence: the page lead, the index rows, the
  // Markdown, llms.txt, JSON-LD, metadata and the social card all use it.
  about: string;
  // The line on the home page's plugin cards.
  short: string;
  // In catalog order.
  skills: Skill[];
  version: string;
  license: string;
};

// The subjects of the plugins' illustrations live in each plugin's
// .claude-plugin/plugin.json instead, where the drawing pipeline reads them; the site never shows them.
const pluginCopy: Record<string, { about: string; short: string }> = {
  workflow: {
    about:
      "Git and GitHub: clean commits, branches linked to issues, pull requests, clear issues, safe CI workflows and tidying old branches.",
    short: "Commits, branches, pull requests, issues and CI.",
  },
  quality: {
    about:
      "Keep code tidy: simplify messy code, name files consistently, organise a project and get an app ready for other languages.",
    short: "Tidy code, consistent names, other languages.",
  },
  security: {
    about:
      "Check a project for security problems and keep its dependencies safe from supply-chain attacks.",
    short: "Security checks and safe dependencies.",
  },
  tooling: {
    about:
      "Set up linting, formatting and type checks, write and review tests, and keep the docs in step with the code.",
    short: "Code checks, tests and up-to-date docs.",
  },
  design: {
    about:
      "Review a design for UX problems, polish how it looks, check accessibility, and get an app ready for the App Store.",
    short: "UX, looks, accessibility and the App Store.",
  },
  business: {
    about:
      "The business side of a product: choose how it earns, set prices, test an idea before building, write the regular report, check the numbers and write proposals.",
    short: "Earning, pricing, reports and proposals.",
  },
};

// The /plugins lead, on the page and in /plugins.md. It names the agents that
// install a whole plugin; skills.sh installs one skill at a time.
export const pluginsLead = `A plugin is a set of related skills that installs in one go in ${new Intl.ListFormat(
  "en-GB",
  { type: "conjunction" },
).format(
  channelIds
    .filter((id) => channels[id].scope === "collection")
    .map((id) => (id === "claude-app" ? "the Claude app" : channels[id].label)),
)}. Pick the set that matches the work you do.`;

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function getPlugins(skills: Skill[]): Plugin[] {
  return collections.map(({ name }) => {
    const copy = pluginCopy[name];
    const own = skills.filter((skill) => skill.collection === name);
    const [first] = own;
    if (copy === undefined || first === undefined) {
      throw new Error(`No plugin words or skills for ${name}`);
    }
    return {
      name,
      title: capitalise(name),
      ...copy,
      skills: own,
      version: first.version,
      license: first.license,
    };
  });
}
