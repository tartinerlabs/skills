import { channelIds, channels } from "./channels";
import { skillQuestions } from "./questions";
import type { Skill } from "./skills";

// The Markdown the site serves to AI assistants and other programs that read
// pages as text: one file per skill at /skills/<name>.md, and /llms.txt as the
// index of them (https://llmstxt.org). Both say what the skill pages say.

const intro =
  "Free, open-source skills that teach Claude, Codex, Cursor and other AI agents how you work: design reviews, app launches, safer code changes and tidier code.";

// The agents with their own install steps; skills.sh is an installer, not an
// agent.
const agents = channelIds
  .filter((id) => id !== "skills-sh")
  .map((id) => channels[id].label)
  .join(", ");

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function href(path: string, siteUrl: URL): string {
  return new URL(path, siteUrl).href;
}

export function skillMarkdown(skill: Skill, siteUrl: URL): string {
  const target = { collection: skill.collection, skill: skill.name };
  const sourceUrl = `https://github.com/${skill.source}/tree/main/plugins/${skill.collection}/skills/${skill.name}`;
  const lines = [
    `# ${skill.title} (${skill.command})`,
    "",
    `> ${skill.about}`,
    "",
    `An agent skill by ${skill.author}, part of the ${capitalise(skill.collection)} collection.`,
    "",
    `- Works in: ${agents}`,
    `- Version: ${skill.version}`,
    `- Licence: ${skill.license}`,
    "- Price: free",
    `- Page: ${href(`/skills/${skill.name}`, siteUrl)}`,
    `- Source: ${sourceUrl}`,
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

export function llmsTxt(skills: Skill[], siteUrl: URL): string {
  const lines = [
    "# Tartiner Labs skills",
    "",
    `> ${intro}`,
    "",
    `${skills.length} skills in ${new Set(skills.map((skill) => skill.collection)).size} collections, free to use (${[...new Set(skills.map((skill) => skill.license))].join(", ")} licence), from https://github.com/tartinerlabs/skills. Each link below is the Markdown version of a skill's page, with what it does and how to install it in each agent.`,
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
  return `${lines.join("\n")}\n`;
}
