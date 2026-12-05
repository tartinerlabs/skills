// The shipped skills and the values their site metadata may take. The
// validator enforces both, and the directory site reads them, so the two never
// drift apart.

// Skill collections: each entry is a `plugins/<name>/` plugin whose
// `skills/<skill>/` directories hold the real skill files. A plugin must be
// self-contained — Codex drops symlinks when it copies a plugin into its cache,
// and the Agent Plugins spec has clients reject paths that resolve outside the
// plugin root. Membership is validated in validateCollections.
export type Collection = {
  name: string;
  skills: string[];
};

export const collections: Collection[] = [
  {
    name: "workflow",
    skills: [
      "clean-branches",
      "commit",
      "create-branch",
      "create-pr",
      "github-actions",
      "github-issues",
    ],
  },
  {
    name: "quality",
    skills: ["refactor", "naming-format", "project-structure", "i18n"],
  },
  { name: "security", skills: ["security", "deps"] },
  { name: "tooling", skills: ["setup", "testing", "update-project"] },
  {
    name: "design",
    skills: [
      "ux-psychology",
      "visual-design",
      "apple-featuring",
      "accessibility",
      "regional-pricing",
    ],
  },
];

// `metadata.goal`: the one job a skill helps with, as the site groups them.
export const goals = [
  "review-a-design",
  "launch-an-app",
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
