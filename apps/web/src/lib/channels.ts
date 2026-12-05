import { collections } from "@repo/validate-skills/catalog";

// How to install the skills in each agent, in the order the site lists them.
// The README's Installation section carries the same steps; change both
// together (channels.test.ts checks the commands match). `verified` is true
// only for steps this repo has already tested on the real client; the rest are
// written from the source's current docs and still need a try before they
// ship. For OpenCode only the install was tested; loading with `@<skill>`
// comes from its docs.

export const channelIds = [
  "claude-app",
  "claude-code",
  "codex",
  "cursor",
  "opencode",
  "antigravity",
  "skills-sh",
] as const;

export type ChannelId = (typeof channelIds)[number];

// "collection": the channel installs a whole collection plugin.
// "skill": the channel installs the one skill.
export type ChannelScope = "collection" | "skill";

export type InstallTarget = {
  collection: string;
  skill: string;
};

// `code` is the exact text to type or paste, when the step has one.
// `afterInstall` marks a step that uses the skill once it is in, so the copy
// button leaves its code out of the install text.
export type InstallStep = {
  text: string;
  code?: string;
  afterInstall?: true;
};

export type Channel = {
  label: string;
  scope: ChannelScope;
  verified: boolean;
  source: string;
  // The copy button's label: says what it puts on the clipboard.
  copyLabel: string;
  steps: (target: InstallTarget) => InstallStep[];
};

const repo = "tartinerlabs/skills";
const marketplace = "tartinerlabs";

export const channels: Record<ChannelId, Channel> = {
  "claude-app": {
    label: "Claude app",
    scope: "collection",
    verified: false,
    source: "https://claude.com/docs/cowork/guide/plugins",
    copyLabel: "Copy marketplace address",
    steps: ({ collection }) => [
      { text: "In the Claude desktop app, open Customize, then Plugins." },
      { text: "Select Add marketplace and enter this:", code: repo },
      { text: `Find the ${collection} plugin and select Install.` },
      {
        text: "Start a new chat and ask for what you need. Claude uses the skill when it fits.",
      },
    ],
  },
  "claude-code": {
    label: "Claude Code",
    scope: "collection",
    verified: true,
    source: "https://code.claude.com/docs/en/discover-plugins",
    copyLabel: "Copy both commands",
    steps: ({ collection, skill }) => [
      {
        text: "Add the Tartiner Labs marketplace:",
        code: `claude plugin marketplace add ${repo}`,
      },
      {
        text: `Install the ${collection} collection:`,
        code: `claude plugin install ${collection}@${marketplace}`,
      },
      {
        text: "Run the skill in Claude Code:",
        code: `/${collection}:${skill}`,
        afterInstall: true,
      },
    ],
  },
  codex: {
    label: "Codex",
    scope: "collection",
    verified: false,
    source: "https://developers.openai.com/codex/plugins/build",
    copyLabel: "Copy both commands",
    steps: ({ collection }) => [
      {
        text: "Add the Tartiner Labs marketplace:",
        code: `codex plugin marketplace add ${repo}`,
      },
      {
        text: `Install the ${collection} collection:`,
        code: `codex plugin add ${collection}@${marketplace}`,
      },
      { text: "Start a new Codex session so it loads the skills." },
    ],
  },
  cursor: {
    label: "Cursor",
    scope: "collection",
    verified: false,
    source: "https://cursor.com/docs/plugins",
    copyLabel: "Copy repository link",
    steps: ({ collection }) => [
      {
        text: "In Cursor, open Customize and choose From GitHub Repository, then paste this:",
        code: `https://github.com/${repo}`,
      },
      {
        text: `Find the ${collection} plugin, select Install, and choose project or user scope.`,
      },
    ],
  },
  opencode: {
    label: "OpenCode",
    scope: "collection",
    verified: true,
    source: "https://opencode.ai/v2/docs/plugins/",
    copyLabel: "Copy command",
    steps: ({ collection, skill }) => [
      {
        text: `Install the ${collection} collection (needs OpenCode v2):`,
        code: `opencode plugin add 'github:${repo}#main::path:plugins/${collection}'`,
      },
      {
        text: "Load the skill in OpenCode:",
        code: `@${skill}`,
        afterInstall: true,
      },
    ],
  },
  antigravity: {
    label: "Antigravity",
    scope: "collection",
    verified: false,
    source: "https://antigravity.google/docs/plugins",
    copyLabel: "Copy both commands",
    steps: ({ collection }) => [
      {
        text: "Download the repository:",
        code: `git clone https://github.com/${repo}.git`,
      },
      {
        text: `Install the ${collection} collection with the Antigravity CLI:`,
        code: `agy plugin install ./skills/plugins/${collection}`,
      },
      { text: "Start a new conversation so Antigravity loads the skills." },
    ],
  },
  "skills-sh": {
    label: "skills.sh",
    scope: "skill",
    verified: true,
    source: "https://skills.sh/docs/cli",
    copyLabel: "Copy command",
    steps: ({ skill }) => [
      {
        text: "Install the skill for Claude Code. Swap claude-code for the agents you use, for example -a cursor -a codex:",
        code: `pnpm dlx skills add ${repo}/${skill} -a claude-code`,
      },
    ],
  },
};

const counts = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// What one install brings in, said plainly, e.g. "Installs the Workflow
// collection — all six skills".
export function installSummary(id: ChannelId, target: InstallTarget): string {
  if (channels[id].scope === "skill") {
    return `Installs ${target.skill} on its own`;
  }
  const found = collections.find(
    (collection) => collection.name === target.collection,
  );
  if (!found) {
    throw new Error(`Unknown collection: ${target.collection}`);
  }
  const size = found.skills.length;
  const name = capitalise(target.collection);
  if (size === 1) {
    return `Installs the ${name} collection — its one skill`;
  }
  const skills =
    size === 2 ? "both skills" : `all ${counts[size] ?? size} skills`;
  return `Installs the ${name} collection — ${skills}`;
}

// The text the install panel's copy button puts on the clipboard: every code
// a step installs with, one per line.
export function installText(id: ChannelId, target: InstallTarget): string {
  return channels[id]
    .steps(target)
    .flatMap((step) =>
      step.code === undefined || step.afterInstall ? [] : [step.code],
    )
    .join("\n");
}
