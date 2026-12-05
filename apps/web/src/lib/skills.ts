import "server-only";

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Audience,
  audiences,
  collections,
  type Goal,
  goals,
  type Origin,
} from "@repo/validate-skills/catalog";
import { parse as parseYaml } from "yaml";

// Reads the shipped skills straight from the repository at build time: the
// validator's collections table says which skills ship, and each SKILL.md's
// frontmatter says how the site lists it. Call it from prerendered routes only;
// the skill files are not part of the deployed server.

export type SkillRule = {
  name: string;
  title: string;
  // One line on what the rule asks for: the first sentence of its **Rule**
  // line, else of its opening paragraph. Null when the file has neither.
  summary: string | null;
  impact: string | null;
};

export type Skill = {
  name: string;
  collection: string;
  command: string;
  title: string;
  description: string;
  // What the skill does, for its page: the description without the sentences
  // that route between skills, led by the short description when the rest
  // doesn't say what the skill does.
  about: string;
  // When to reach for the skill: the description's "Use when…" sentence, said
  // to a person ("Use it when…"). Null when the description has none.
  whenToUse: string | null;
  shortDescription: string;
  license: string;
  goal: Goal;
  audience: Audience[];
  ruleCount: number;
  referenceCount: number;
  rules: SkillRule[];
  // The summary the skill prints when it finishes, when SKILL.md gives one
  // under an "Output" heading; null for the rest.
  sampleOutput: string | null;
  version: string;
  source: string;
  author: string;
  origin: Origin;
  // When the skill's SKILL.md first landed (ISO date), or null when git
  // history isn't there to say.
  added: string | null;
};

const source = "tartinerlabs/skills";
const author = "Tartiner Labs";
// Every skill in the collections table is Tartiner Labs' own.
const origin: Origin = "official";

// `next build` and the tests both run from apps/web.
const repoRoot = join(process.cwd(), "..", "..");

type Fields = Record<string, unknown>;

function readFrontmatter(file: string): { fields: Fields; body: string } {
  const text = readFileSync(file, "utf8");
  const end = text.startsWith("---\n") ? text.indexOf("\n---\n", 3) : -1;
  if (end < 0) {
    return { fields: {}, body: text };
  }
  const value: unknown = parseYaml(text.slice(4, end + 1));
  const fields =
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Fields)
      : {};
  return { fields, body: text.slice(end + "\n---\n".length) };
}

function text(fields: unknown, key: string): string {
  if (fields === null || typeof fields !== "object") {
    return "";
  }
  const value = (fields as Fields)[key];
  return typeof value === "string" ? value.trim() : "";
}

function markdownFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort();
}

// Markdown to the plain text a page shows: link text, no emphasis or code
// marks, and a file a skill points to by its name ("rules/change-scope.md"
// reads "change scope").
function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`(?:[\w.-]+\/)*([\w-]+)\.md`/g, (_, name: string) =>
      name.replaceAll("-", " "),
    )
    .replace(/\*\*|`/g, "")
    .trim();
}

// Up to the first full stop that ends a sentence, so "e.g." doesn't cut it.
function firstSentence(text: string): string {
  return (/^[\s\S]*?[.!?](?=\s+[A-Z(“"]|$)/.exec(text)?.[0] ?? text).trim();
}

// A rule's title comes from its frontmatter, then its first heading (the
// setup rules carry no frontmatter), then its file name. Its summary comes
// from the **Rule** line, else the first paragraph of prose.
function readRule(dir: string, file: string): SkillRule {
  const name = file.slice(0, -".md".length);
  const { fields, body } = readFrontmatter(join(dir, file));
  const heading = /^# (.+)$/m.exec(body)?.[1]?.trim();
  const rule =
    /^\*\*Rule\*\*:\s*(.+)$/m.exec(body)?.[1] ??
    body
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .find((paragraph) => /^[A-Za-z]/.test(paragraph));
  return {
    name,
    title: text(fields, "title") || heading || name,
    summary: rule === undefined ? null : firstSentence(plainText(rule)),
    impact: text(fields, "impact") || null,
  };
}

// The description's sentences, minus the ones that route between skills
// ("Use when…", "Not for…", "Pair with…"), which are there for agents. When
// what's left doesn't open with what the skill does, the short description
// leads, followed by any "Covers…" scope line.
function readAbout(description: string, shortDescription: string): string {
  const sentences = description
    .split(/(?<=[.!?])\s+(?=[A-Z(“"])/)
    .filter((sentence) => !/^(Use when|Not for|Pair with)\b/.test(sentence));
  const [first] = sentences;
  if (first !== undefined && /^(?!Covers\b)[A-Z][a-z]+s\b/.test(first)) {
    return plainText(sentences.join(" "));
  }
  const scope = sentences.filter((sentence) => sentence.startsWith("Covers "));
  return plainText([shortDescription, ...scope].join(" "));
}

// The description's "Use when…" sentence, which is written for agents, turned
// to face the reader.
function readWhenToUse(description: string): string | null {
  const sentence = description
    .split(/(?<=[.!?])\s+(?=[A-Z(“"])/)
    .find((part) => part.startsWith("Use when "));
  return sentence === undefined
    ? null
    : plainText(sentence.replace(/^Use when /, "Use it when "));
}

// The first code block under an "Output" heading, when nothing else comes
// first. Headings inside the block belong to the sample.
function readSampleOutput(body: string): string | null {
  const heading = /^#{2,4} .*\bOutput\b.*$/m.exec(body);
  if (heading === null) {
    return null;
  }
  const rest = body.slice(heading.index + heading[0].length);
  const block = /^```[^\n]*\n([\s\S]*?)^```/m.exec(rest);
  if (block === null || /^#{1,6} /m.test(rest.slice(0, block.index))) {
    return null;
  }
  return block[1]?.trimEnd() || null;
}

function required(value: string, field: string, skill: string): string {
  if (value === "") {
    throw new Error(`${skill}: SKILL.md has no \`${field}\``);
  }
  return value;
}

function toGoal(value: string, skill: string): Goal {
  const goal = goals.find((allowed) => allowed === value);
  if (goal === undefined) {
    throw new Error(`${skill}: unknown goal \`${value}\``);
  }
  return goal;
}

function toAudience(value: string, skill: string): Audience[] {
  return value.split(",").map((part) => {
    const audience = audiences.find((allowed) => allowed === part.trim());
    if (audience === undefined) {
      throw new Error(`${skill}: unknown audience \`${part.trim()}\``);
    }
    return audience;
  });
}

function readVersion(root: string): string {
  const manifest = JSON.parse(
    readFileSync(join(root, ".release-please-manifest.json"), "utf8"),
  ) as Record<string, unknown>;
  return required(text(manifest, "."), "version", ".release-please-manifest");
}

// The commit date that first added the file, following renames. A shallow
// clone's boundary commit reads as adding every file, which only makes skills
// tie; no git at all gives null.
function firstAdded(root: string, file: string): string | null {
  try {
    const dates = execFileSync(
      "git",
      ["log", "--diff-filter=A", "--follow", "--format=%cI", "--", file],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    return dates === "" ? null : (dates.split("\n").at(-1) ?? null);
  } catch {
    return null;
  }
}

export function getSkills(root: string = repoRoot): Skill[] {
  const version = readVersion(root);

  return collections.flatMap((collection) =>
    collection.skills.map((name) => {
      const dir = join(root, "plugins", collection.name, "skills", name);
      const { fields, body } = readFrontmatter(join(dir, "SKILL.md"));
      const { metadata } = fields;
      const description = required(
        text(fields, "description"),
        "description",
        name,
      );
      const shortDescription = required(
        text(metadata, "short-description"),
        "metadata.short-description",
        name,
      );
      const rulesDir = join(dir, "rules");
      const rules = markdownFiles(rulesDir).map((file) =>
        readRule(rulesDir, file),
      );

      return {
        name,
        collection: collection.name,
        command: `/${collection.name}:${name}`,
        title: required(text(metadata, "title"), "metadata.title", name),
        description,
        about: readAbout(description, shortDescription),
        whenToUse: readWhenToUse(description),
        shortDescription,
        license: required(text(fields, "license"), "license", name),
        goal: toGoal(text(metadata, "goal"), name),
        audience: toAudience(
          required(text(metadata, "audience"), "metadata.audience", name),
          name,
        ),
        ruleCount: rules.length,
        referenceCount: markdownFiles(join(dir, "references")).length,
        rules,
        sampleOutput: readSampleOutput(body),
        version,
        source,
        author,
        origin,
        added: firstAdded(root, join(dir, "SKILL.md")),
      };
    }),
  );
}
