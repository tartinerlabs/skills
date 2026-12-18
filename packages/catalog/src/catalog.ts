// The shipped skills and the values their site metadata may take. The
// validator enforces both, and the directory site reads them, so the two never
// drift apart.

// Skill collections: each entry is a `plugins/<name>/` plugin whose
// `skills/<skill>/` directories hold the real skill files. A plugin must be
// self-contained — Codex drops symlinks when it copies a plugin into its cache,
// and the Agent Plugins spec has clients reject paths that resolve outside the
// plugin root. Membership is validated in validateCollections.
//
// `added` is the day the skill first shipped (YYYY-MM-DD); the site sorts its
// "Newest" view by it. Write today's date when adding a skill.
export type CatalogSkill = {
  name: string;
  added: string;
};

export type Collection = {
  name: string;
  skills: CatalogSkill[];
};

export const collections: Collection[] = [
  {
    name: "workflow",
    skills: [
      { name: "clean-branches", added: "2026-09-30" },
      { name: "commit", added: "2026-02-14" },
      { name: "create-branch", added: "2026-02-14" },
      { name: "create-pr", added: "2026-02-14" },
      { name: "github-actions", added: "2026-02-15" },
      { name: "github-issues", added: "2026-02-19" },
      { name: "xcode-cloud", added: "2026-12-16" },
      { name: "release", added: "2026-12-18" },
    ],
  },
  {
    name: "quality",
    skills: [
      { name: "refactor", added: "2026-02-15" },
      { name: "naming-format", added: "2026-02-15" },
      { name: "project-structure", added: "2026-02-14" },
      { name: "i18n", added: "2026-10-19" },
      { name: "ai-integration", added: "2026-12-05" },
      { name: "sdk-config", added: "2026-12-05" },
    ],
  },
  {
    name: "security",
    skills: [
      { name: "security", added: "2026-02-14" },
      { name: "deps", added: "2026-04-04" },
    ],
  },
  {
    name: "tooling",
    skills: [
      { name: "setup", added: "2026-02-15" },
      { name: "testing", added: "2026-02-15" },
      { name: "update-project", added: "2026-02-14" },
    ],
  },
  {
    name: "design",
    skills: [
      { name: "ux-psychology", added: "2026-10-18" },
      { name: "visual-design", added: "2026-10-31" },
      { name: "apple-featuring", added: "2026-10-18" },
      { name: "accessibility", added: "2026-10-18" },
      { name: "regional-pricing", added: "2026-12-02" },
      { name: "logo-design", added: "2026-12-05" },
      { name: "link-previews", added: "2026-12-06" },
      { name: "video", added: "2026-12-07" },
    ],
  },
  {
    name: "business",
    skills: [
      { name: "monetisation", added: "2026-12-07" },
      { name: "pricing", added: "2026-12-07" },
      { name: "idea-validation", added: "2026-12-07" },
      { name: "business-report", added: "2026-12-07" },
      { name: "fact-check", added: "2026-12-07" },
      { name: "proposal", added: "2026-12-07" },
    ],
  },
];

// `metadata.goal`: the one job a skill helps with, as the site groups them.
export const goals = [
  "review-a-design",
  "launch-an-app",
  "run-a-business",
  "ship-code-safely",
  "keep-code-tidy",
] as const;

export type Goal = (typeof goals)[number];

// `metadata.audience`: who the skill is for, as a comma-separated list.
export const audiences = [
  "developers",
  "designers",
  "founders",
  "product-managers",
  "team-leads",
] as const;

export type Audience = (typeof audiences)[number];

// Who wrote a skill, for the site's badge: `official` is written and maintained
// by Tartiner Labs, `community` comes from an outside author. Every shipped
// skill is official today.
export const origins = ["official", "community"] as const;

export type Origin = (typeof origins)[number];
