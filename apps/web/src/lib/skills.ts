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
} from "@repo/validate-skills/catalog";
import { parse as parseYaml } from "yaml";

// Reads the shipped skills straight from the repository at build time: the
// validator's collections table says which skills ship, and each SKILL.md's
// frontmatter says how the site lists it. Call it from prerendered routes only;
// the skill files are not part of the deployed server.

export type SkillRule = {
  name: string;
  title: string;
  impact: string | null;
};

export type Skill = {
  name: string;
  collection: string;
  command: string;
  title: string;
  description: string;
  shortDescription: string;
  goal: Goal;
  audience: Audience[];
  ruleCount: number;
  referenceCount: number;
  rules: SkillRule[];
  version: string;
  source: string;
  author: string;
  // When the skill's SKILL.md first landed (ISO date), or null when git
  // history isn't there to say.
  added: string | null;
};

const source = "tartinerlabs/skills";
const author = "Tartiner Labs";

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

// A rule's title comes from its frontmatter, then its first heading (the
// setup rules carry no frontmatter), then its file name.
function readRule(dir: string, file: string): SkillRule {
  const name = file.slice(0, -".md".length);
  const { fields, body } = readFrontmatter(join(dir, file));
  const heading = /^# (.+)$/m.exec(body)?.[1]?.trim();
  return {
    name,
    title: text(fields, "title") || heading || name,
    impact: text(fields, "impact") || null,
  };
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
      const { fields } = readFrontmatter(join(dir, "SKILL.md"));
      const { metadata } = fields;
      const rulesDir = join(dir, "rules");
      const rules = markdownFiles(rulesDir).map((file) =>
        readRule(rulesDir, file),
      );

      return {
        name,
        collection: collection.name,
        command: `/${collection.name}:${name}`,
        title: required(text(metadata, "title"), "metadata.title", name),
        description: required(text(fields, "description"), "description", name),
        shortDescription: required(
          text(metadata, "short-description"),
          "metadata.short-description",
          name,
        ),
        goal: toGoal(text(metadata, "goal"), name),
        audience: toAudience(
          required(text(metadata, "audience"), "metadata.audience", name),
          name,
        ),
        ruleCount: rules.length,
        referenceCount: markdownFiles(join(dir, "references")).length,
        rules,
        version,
        source,
        author,
        added: firstAdded(root, join(dir, "SKILL.md")),
      };
    }),
  );
}
