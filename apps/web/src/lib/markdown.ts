import { channelIds, channels } from "./channels";
import { findLanding, type Landing } from "./landing";
import { type Mod, modInstallCommands, modsLead, modsScope } from "./mods";
import { type Plugin, pluginsLead } from "./plugins";
import { skillQuestions } from "./questions";
import type { Skill } from "./skills";

// The Markdown the site serves to AI assistants and other programs that read
// pages as text: one file per skill at /skills/<name>.md and per plugin at
// /plugins/<name>.md, one per mod at /mods/<name>.md, /plugins.md and
// /mods.md for the index pages, and /llms.txt as the index of them
// (https://llmstxt.org). Each says what its page says.

const intro =
  "Free, open-source skills that teach Claude, Codex, Cursor and other AI agents how you work: design reviews, app launches, safer code changes and tidier code.";

// The agents with their own install steps; skills.sh is an installer, not an
// agent.
const agents = channelIds
  .filter((id) => id !== "skills-sh")
  .map((id) => channels[id].label)
  .join(", ");

// The jobs the skills are right for, and the ones they are not, so an
// assistant can tell when to suggest them.
const whenToUse = [
  "Use them when someone wants their AI coding agent to do a routine job the same careful way every time: commit, open a pull request, create a branch, file an issue or clean up merged branches.",
  "Use them to review a screen or a whole app for UX, visual design or accessibility (WCAG 2.2 AA) problems, on the web, Apple platforms, Android or React Native.",
  "Use them to make code changes safer: scan for secrets and vulnerabilities, check dependencies before installing them, and pin GitHub Actions.",
  "Use them to keep a codebase tidy: refactoring, naming and file layout, tests, translations and project setup.",
  "Use them to prepare an App Store launch: featuring nominations and regional pricing.",
  "Do not expect the skills themselves to run as a hosted service: a skill is a Markdown file that runs inside the user's own agent, and nothing is sent to Tartiner Labs.",
];

function howToUse(siteUrl: URL): string[] {
  return [
    "Pick the skill whose description matches the task from the lists below, or the plugin that installs a whole set, then read its Markdown page for the install steps for the user's agent.",
    `In Claude Code, a skill runs as \`/<plugin>:<skill>\` (for example \`/workflow:commit\`) once its plugin is installed, or loads by itself when the task matches.`,
    // The example addresses stay bare, not in (url) form, so each Markdown
    // link in the lists below appears exactly once.
    "Mods are different: they change Claude Code itself (lines above the prompt, toasts, guards on commands) and run in Claude Code only. Suggest one when the user wants Claude Code to show or watch something for them.",
    `Any page answers in Markdown when the request has the header \`Accept: text/markdown\`; skill, plugin and mod pages also have a Markdown version at their address plus \`.md\`, such as ${href("/skills/commit.md", siteUrl)}, ${href("/plugins/workflow.md", siteUrl)} and ${href("/mods/git-status.md", siteUrl)}.`,
    `To read the list as data, call the read-only JSON API at ${href("/api/skills", siteUrl)}; ${href("/openapi.json", siteUrl)} describes it.`,
  ];
}

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function href(path: string, siteUrl: URL): string {
  return new URL(path, siteUrl).href;
}

export function skillMarkdown(skill: Skill, siteUrl: URL): string {
  const target = { collection: skill.collection, skill: skill.name };
  const sourceUrl = `https://github.com/${skill.source}/tree/main/plugins/${skill.collection}/skills/${skill.name}`;
  const guides = [
    findLanding("goal", skill.goal),
    ...skill.audience.map((audience) => findLanding("audience", audience)),
  ]
    .filter((guide): guide is Landing => guide !== undefined)
    .map((guide) => `[${guide.label}](${href(guide.path, siteUrl)})`);
  const lines = [
    `# ${skill.title} (${skill.command})`,
    "",
    `> ${skill.about}`,
    "",
    `An agent skill by ${skill.author}, part of the [${capitalise(skill.collection)} plugin](${href(`/plugins/${skill.collection}.md`, siteUrl)}).`,
    "",
    `- Works in: ${agents}`,
    `- Version: ${skill.version}`,
    `- Licence: ${skill.license}`,
    "- Price: free",
    `- Page: ${href(`/skills/${skill.name}`, siteUrl)}`,
    `- Source: ${sourceUrl}`,
    ...(guides.length > 0 ? [`- Guides: ${guides.join(", ")}`] : []),
    "",
    "## How to install",
  ];
  for (const id of channelIds) {
    const channel = channels[id];
    lines.push("", `### ${channel.label}`, "");
    channel.steps(target).forEach((step, index) => {
      lines.push(`${index + 1}. ${step.text}`);
      if (step.code !== undefined) {
        lines.push("", "   ```", `   ${step.code}`, "   ```", "");
      }
    });
  }
  if (skill.rules.length > 0) {
    lines.push("", "## What it covers", "");
    for (const rule of skill.rules) {
      lines.push(
        rule.summary === null
          ? `- **${rule.title}**`
          : `- **${rule.title}**: ${rule.summary}`,
      );
    }
  }
  if (skill.sampleOutput !== null) {
    lines.push(
      "",
      "## What you see",
      "",
      "The summary it ends with. The brackets fill in from your project.",
      "",
      "```",
      skill.sampleOutput,
      "```",
    );
  }
  lines.push("", "## Common questions");
  for (const { question, answer } of skillQuestions(skill)) {
    lines.push("", `### ${question}`, "", answer);
  }
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n")}\n`;
}

export function pluginMarkdown(plugin: Plugin, siteUrl: URL): string {
  const target = { collection: plugin.name, skill: "" };
  const lines = [
    `# ${plugin.title} plugin`,
    "",
    `> ${plugin.about}`,
    "",
    `A plugin by Tartiner Labs: ${plugin.skills.length} agent skills that install together.`,
    "",
    `- Works in: ${agents}`,
    `- Version: ${plugin.version}`,
    `- Licence: ${plugin.license}`,
    "- Price: free",
    `- Page: ${href(`/plugins/${plugin.name}`, siteUrl)}`,
    `- Source: https://github.com/tartinerlabs/skills/tree/main/plugins/${plugin.name}`,
    "",
    "## Skills",
    "",
    ...plugin.skills.map(
      (skill) =>
        `- [${skill.title} (${skill.command})](${href(`/skills/${skill.name}.md`, siteUrl)}): ${skill.shortDescription}`,
    ),
    "",
    "## How to install",
  ];
  for (const id of channelIds) {
    const channel = channels[id];
    lines.push("", `### ${channel.label}`, "");
    if (channel.scope === "skill") {
      lines.push(
        `${channel.label} installs one skill at a time and has no plugins; each skill's Markdown page above has its own command.`,
      );
      continue;
    }
    channel
      .steps(target)
      .filter((step) => !step.afterInstall)
      .forEach((step, index) => {
        lines.push(`${index + 1}. ${step.text}`);
        if (step.code !== undefined) {
          lines.push("", "   ```", `   ${step.code}`, "   ```", "");
        }
      });
  }
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n")}\n`;
}

export function pluginsMarkdown(plugins: Plugin[], siteUrl: URL): string {
  return [
    "# Plugins",
    "",
    `> ${intro}`,
    "",
    pluginsLead,
    "",
    "## Plugins",
    "",
    ...plugins.map(
      (plugin) =>
        `- [${plugin.title} plugin](${href(`/plugins/${plugin.name}.md`, siteUrl)}): ${plugin.about} (${plugin.skills.length} skills)`,
    ),
    `- [All skills (llms.txt)](${href("/llms.txt", siteUrl)})`,
    "",
  ].join("\n");
}

export function modMarkdown(mod: Mod, siteUrl: URL): string {
  const lines = [
    `# ${mod.title} (a Claude Code mod)`,
    "",
    `> ${mod.about}`,
    "",
    `A mod by Tartiner Labs. ${modsScope}`,
    "",
    `- Works in: ${mod.worksIn}`,
    `- Shows in: ${mod.shows.join(", ")}`,
    `- Version: ${mod.version}`,
    `- Licence: ${mod.license}`,
    "- Price: free",
    `- Page: ${href(`/mods/${mod.name}`, siteUrl)}`,
    `- Notes: ${mod.notesUrl}`,
    `- Source: https://github.com/tartinerlabs/skills/tree/main/mods/${mod.name}`,
    "",
    "## What it does",
    "",
    mod.details,
  ];
  if (mod.example !== null) {
    lines.push("", "## What you see", "", "```text", mod.example, "```");
  }
  if (mod.settings.length > 0) {
    lines.push("", "## Settings", "");
    for (const setting of mod.settings) {
      const choices =
        setting.options.length > 0
          ? ` One of ${setting.options.map((option) => `\`${option}\``).join(", ")}; default \`${setting.default}\`.`
          : setting.default === ""
            ? " Empty by default."
            : ` Default \`${setting.default}\`.`;
      lines.push(
        `- **${setting.title}** (\`${setting.key}\`): ${setting.description}${choices}`,
      );
    }
  }
  const [addMarketplace, install] = modInstallCommands(mod.name);
  lines.push(
    "",
    "## How to install",
    "",
    "1. Add the Tartiner Labs marketplace:",
    "",
    "   ```",
    `   ${addMarketplace}`,
    "   ```",
    "",
    "2. Install the mod:",
    "",
    "   ```",
    `   ${install}`,
    "   ```",
  );
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n")}\n`;
}

export function modsMarkdown(mods: Mod[], siteUrl: URL): string {
  return [
    "# Mods for Claude Code",
    "",
    `> ${modsLead}`,
    "",
    modsScope,
    "",
    "## Mods",
    "",
    ...mods.map(
      (mod) =>
        `- [${mod.title}](${href(`/mods/${mod.name}.md`, siteUrl)}): ${mod.summary} Works in: ${mod.worksIn}.`,
    ),
    `- [All skills (llms.txt)](${href("/llms.txt", siteUrl)})`,
    "",
  ].join("\n");
}

export function llmsTxt(
  skills: Skill[],
  plugins: Plugin[],
  mods: Mod[],
  siteUrl: URL,
): string {
  const lines = [
    "# Tartiner Labs skills",
    "",
    `> ${intro}`,
    "",
    `${skills.length} skills in ${plugins.length} plugins, and ${mods.length} mods for Claude Code, free to use (${[...new Set(skills.map((skill) => skill.license))].join(", ")} licence), from https://github.com/tartinerlabs/skills. Each link below is the Markdown version of a skill's, plugin's or mod's page, with what it does and how to install it in each agent.`,
    "",
    "When to use these skills:",
    "",
    ...whenToUse.map((line) => `- ${line}`),
    "",
    "How an agent should use them:",
    "",
    ...howToUse(siteUrl).map((line) => `- ${line}`),
    "",
    "## Plugins",
    "",
    ...plugins.map(
      (plugin) =>
        `- [${plugin.title} plugin](${href(`/plugins/${plugin.name}.md`, siteUrl)}): ${plugin.about}`,
    ),
    `- [All plugins](${href("/plugins.md", siteUrl)}): what a plugin is and how to install one`,
  ];
  const collections = [...new Set(skills.map((skill) => skill.collection))];
  for (const collection of collections) {
    lines.push("", `## ${capitalise(collection)}`, "");
    for (const skill of skills.filter((s) => s.collection === collection)) {
      lines.push(
        `- [${skill.title} (${skill.command})](${href(`/skills/${skill.name}.md`, siteUrl)}): ${skill.shortDescription}`,
      );
    }
  }
  lines.push("", "## Mods", "");
  for (const mod of mods) {
    lines.push(
      `- [${mod.title}](${href(`/mods/${mod.name}.md`, siteUrl)}): ${mod.summary} Works in: ${mod.worksIn}.`,
    );
  }
  lines.push(
    `- [All mods](${href("/mods.md", siteUrl)}): what a mod is and where it runs`,
    "",
    "## API",
    "",
    `- [OpenAPI description](${href("/openapi.json", siteUrl)}): the read-only JSON API, every endpoint a GET with no key`,
    `- [All skills as JSON](${href("/api/skills", siteUrl)}): name, collection, description and links for each skill`,
    `- [API catalog](${href("/.well-known/api-catalog", siteUrl)}): RFC 9727 linkset pointing to the OpenAPI description`,
    "",
    "## About",
    "",
    `- [About](${href("/about", siteUrl)}): who makes the skills and where they work`,
    `- [Contact](${href("/contact", siteUrl)}): report a problem or ask for a skill`,
    `- [Privacy](${href("/privacy", siteUrl)}): what the site collects`,
    "- [Source code](https://github.com/tartinerlabs/skills): the skills, their validator and this site",
    "- [Tartiner Labs on GitHub](https://github.com/tartinerlabs): the publisher's other projects",
  );
  return `${lines.join("\n")}\n`;
}

// What a program that asked for Markdown gets for a missing page, with the
// 404 status.
export function notFoundMarkdown(siteUrl: URL): string {
  return [
    "# Page not found",
    "",
    "There is no page at this address. The link may be old, or the skill may have a new name.",
    "",
    `- [All skills (llms.txt)](${href("/llms.txt", siteUrl)}): every skill, with when to use it`,
    `- [All plugins](${href("/plugins.md", siteUrl)}): the sets of skills that install together`,
    `- [All mods](${href("/mods.md", siteUrl)}): the mods for Claude Code`,
    `- [Sitemap](${href("/sitemap.xml", siteUrl)}): every page on the site`,
    `- [Home page](${href("/", siteUrl)})`,
    "",
  ].join("\n");
}
