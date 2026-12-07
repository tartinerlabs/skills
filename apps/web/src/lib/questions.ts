import type { Audience, Goal } from "@repo/catalog";
import { channelIds, channels } from "./channels";
import type { Skill } from "./skills";

// The questions people ask about a skill before installing it, each with a
// short answer that stands on its own, so a search engine or an AI assistant
// can quote it. The skill page and its Markdown version both show them.
// Backticks in an answer mark text to type.

export type SkillQuestion = { question: string; answer: string };

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

// The audience as it reads mid-sentence: "product managers", "team leads".
function audienceName(audience: Audience): string {
  return audience.replaceAll("-", " ");
}

// What each goal's audience wants, to finish "… who want to".
const goalWants: Record<Goal, string> = {
  "review-a-design": "review a design",
  "launch-an-app": "launch an app",
  "run-a-business": "run a business",
  "ship-code-safely": "ship code safely",
  "keep-code-tidy": "keep code tidy",
};

function capitalise(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function installAnswer(skill: Skill): string {
  const target = { collection: skill.collection, skill: skill.name };
  const [addMarketplace, install] = channels["claude-code"]
    .steps(target)
    .flatMap((step) =>
      step.code === undefined || step.afterInstall ? [] : [step.code],
    );
  const [alone] = channels["skills-sh"]
    .steps(target)
    .flatMap((step) => (step.code === undefined ? [] : [step.code]));
  const others = channelIds
    .filter((id) => id !== "claude-code" && id !== "skills-sh")
    .map((id) => (id === "claude-app" ? "the Claude app" : channels[id].label));
  return `In Claude Code, run \`${addMarketplace}\`, then \`${install}\`, and start it with \`${skill.command}\`. That installs the whole ${capitalise(skill.collection)} collection. It also installs in ${list.format(others)}; pick your agent in the install steps on this page. To install this skill on its own, run \`${alone}\`.`;
}

export function skillQuestions(skill: Skill): SkillQuestion[] {
  const who = list.format(skill.audience.map(audienceName));
  return [
    ...(skill.whenToUse === null
      ? []
      : [{ question: "When should I use it?", answer: skill.whenToUse }]),
    {
      question: "Who is it for?",
      answer: `${capitalise(who)} who want to ${goalWants[skill.goal]}. You don't need to know how it works: ask your AI agent for the task in your own words, or run \`${skill.command}\`.`,
    },
    { question: "How do I install it?", answer: installAnswer(skill) },
    {
      question: "Is it free?",
      answer: `Yes. It is free and open source under the ${skill.license} licence, published by ${skill.author} at https://github.com/${skill.source}.`,
    },
  ];
}
