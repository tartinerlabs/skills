import { type Audience, audiences, type Goal, goals } from "@repo/catalog";
import { channelIds, channels } from "./channels";
import { featured } from "./directory";
import type { SkillQuestion } from "./questions";
import type { Skill } from "./skills";

// The guide pages: one per audience (/for/designers) and one per goal
// (/goals/launch-an-app). Each lists the skills tagged for it in their
// SKILL.md, with an introduction and answers written for that reader. The
// lists come from the skills; only the words here are written by hand.

export type Landing = {
  kind: "audience" | "goal";
  slug: Audience | Goal;
  path: string;
  // The heading, split so its last word takes the accent: "Skills for" +
  // "designers".
  lead: string;
  word: string;
  // Short name for links to the page: "Designers", "Launch an app".
  label: string;
  // What the skills on the page teach an agent to do, to finish "… skills
  // that teach Claude, Codex, Cursor and other AI agents to".
  teaches: string;
  // True when the reader may not write code themselves.
  plainLanguage: boolean;
};

const audienceCopy: Record<
  Audience,
  Omit<Landing, "kind" | "slug" | "path">
> = {
  developers: {
    lead: "Skills for",
    word: "developers",
    label: "Developers",
    teaches:
      "work the way your team does: clean commits and pull requests, tests, security checks and tidy code",
    plainLanguage: false,
  },
  designers: {
    lead: "Skills for",
    word: "designers",
    label: "Designers",
    teaches:
      "review a design the way a careful designer would: usability, visual polish and accessibility",
    plainLanguage: true,
  },
  founders: {
    lead: "Skills for",
    word: "founders",
    label: "Founders",
    teaches:
      "help you ship and sell an app: design reviews, App Store featuring and pricing, and getting ready for other languages",
    plainLanguage: true,
  },
  "product-managers": {
    lead: "Skills for product",
    word: "managers",
    label: "Product managers",
    teaches:
      "catch UX problems, write clear issues and get a product ready for other languages",
    plainLanguage: true,
  },
  "team-leads": {
    lead: "Skills for team",
    word: "leads",
    label: "Team leads",
    teaches:
      "keep a team's work consistent: pull requests, CI, dependencies, security and docs",
    plainLanguage: false,
  },
};

const goalCopy: Record<Goal, Omit<Landing, "kind" | "slug" | "path">> = {
  "review-a-design": {
    lead: "Skills to review a",
    word: "design",
    label: "Review a design",
    teaches:
      "review a screen or flow for usability, visual polish and accessibility",
    plainLanguage: true,
  },
  "launch-an-app": {
    lead: "Skills to launch an",
    word: "app",
    label: "Launch an app",
    teaches:
      "get an app ready for launch: App Store featuring, prices by country and other languages",
    plainLanguage: true,
  },
  "run-a-business": {
    lead: "Skills to run a",
    word: "business",
    label: "Run a business",
    teaches:
      "run the business side of a product: how it earns, what to charge, whether an idea is worth building, reports, proposals and checking the numbers",
    plainLanguage: true,
  },
  "ship-code-safely": {
    lead: "Skills to ship code",
    word: "safely",
    label: "Ship code safely",
    teaches:
      "make code changes safer: branches, commits, pull requests, CI, dependencies and security checks",
    plainLanguage: false,
  },
  "keep-code-tidy": {
    lead: "Skills to keep code",
    word: "tidy",
    label: "Keep code tidy",
    teaches:
      "keep a codebase easy to work in: simpler code, consistent names, clear structure, tests and up-to-date docs",
    plainLanguage: false,
  },
};

export const landings: Landing[] = [
  ...audiences.map((slug) => ({
    kind: "audience" as const,
    slug,
    path: `/for/${slug}`,
    ...audienceCopy[slug],
  })),
  ...goals.map((slug) => ({
    kind: "goal" as const,
    slug,
    path: `/goals/${slug}`,
    ...goalCopy[slug],
  })),
];

export function findLanding(
  kind: Landing["kind"],
  slug: string,
): Landing | undefined {
  return landings.find((l) => l.kind === kind && l.slug === slug);
}

// The page's skills, in the home page's Featured order.
export function landingSkills(landing: Landing, skills: Skill[]): Skill[] {
  const order = (skill: Skill) => {
    const index = (featured as readonly string[]).indexOf(skill.name);
    return index < 0 ? featured.length : index;
  };
  return skills
    .filter((skill) =>
      landing.kind === "goal"
        ? skill.goal === landing.slug
        : (skill.audience as string[]).includes(landing.slug),
    )
    .sort((a, b) => order(a) - order(b));
}

const numbers = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];

export function landingIntro(landing: Landing, count: number): string {
  const many = `${numbers[count] ?? count} free ${count === 1 ? "skill that teaches" : "skills that teach"}`;
  return `${many} Claude, Codex, Cursor and other AI agents to ${landing.teaches}.`;
}

// The collections the page's skills install with, most skills first.
export function landingCollections(skills: Skill[]): string[] {
  const counts = new Map<string, number>();
  for (const skill of skills) {
    counts.set(skill.collection, (counts.get(skill.collection) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

// The Claude Code commands that install every skill on the page.
export function landingInstall(skills: Skill[]): string[] {
  const [first] = skills;
  if (first === undefined) {
    return [];
  }
  const codes = (collection: string) =>
    channels["claude-code"]
      .steps({ collection, skill: first.name })
      .flatMap((step) =>
        step.code === undefined || step.afterInstall ? [] : [step.code],
      );
  return [...new Set(landingCollections(skills).flatMap(codes))];
}

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

// Backticks in an answer mark text to type, as in a skill's own questions.
export function landingQuestions(
  landing: Landing,
  skills: Skill[],
): SkillQuestion[] {
  const agents = channelIds
    .filter((id) => id !== "skills-sh")
    .map((id) => (id === "claude-app" ? "the Claude app" : channels[id].label));
  const install = landingInstall(skills).map((code) => `\`${code}\``);
  const licences = [...new Set(skills.map((skill) => skill.license))];
  return [
    ...(landing.plainLanguage
      ? [
          {
            question: "Do I need to write code?",
            answer:
              "No. Ask your AI agent for the task in your own words, and the skill tells it what to check and how to report back. Some skills change files in a project; the agent makes those changes, not you.",
          },
        ]
      : []),
    {
      question: "Which tools do they work in?",
      answer: `They work in ${list.format(agents)}. Each skill's page has the steps for every one of them.`,
    },
    {
      question: "How do I install them?",
      answer: `In Claude Code, run ${list.format(install)}. A skill then runs when you ask for its task, or by its command, such as \`${skills[0]?.command}\`.`,
    },
    {
      question: "Are they free?",
      answer: `Yes. They are free and open source under the ${list.format(licences)} licence, published by Tartiner Labs at https://github.com/tartinerlabs/skills.`,
    },
  ];
}
