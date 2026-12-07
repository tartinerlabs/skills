// Per-skill checks: frontmatter, site metadata, line budgets, eager-load
// phrasing and the rules/ and references/ files.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { audiences, goals } from "@repo/catalog";
import { parse as parseYaml } from "yaml";
import {
  byteLength,
  errorMessage,
  type SkillRef,
  sortedEntries,
} from "./shared.ts";

const rulesRefRE = /rules\/([A-Za-z0-9][A-Za-z0-9-]*)\.md/g;
const referencesRefRE = /references\/([A-Za-z0-9][A-Za-z0-9-]*)\.md/g;
const skillNameRE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Up-front "read everything" phrasing defeats progressive disclosure: the
// rules table plus the workflow steps already say what to read when.
// Deliberately narrow — "read each rule file" is legitimate in the
// install/generate skills, which genuinely apply every rule. The second
// alternative stays bound to a read instruction on the same line: hard-stop
// phrasing like "do not skip or ask" is sanctioned on its own, and commit's
// refusal on a secret-scanner hit relies on it.
const eagerLoadRE =
  /\bread (all|every) [^.\n]{0,40}\b(rule|reference) files?\b|\bread\b[^\n]{0,60}\bdo not skip or ask\b/i;

// Frontmatter limits from the Agent Skills spec (agentskills.io/specification).
const maxDescriptionLen = 1024;
export const maxCompatibilityLen = 500;
const maxSkillNameLen = 64;

// Content budgets, measured like `wc -l`. SKILL.md is the always-loaded entry
// point, so detail belongs in rules/ or references/ instead. Both ceilings sit
// just above the current maxima — raise them only with a reason, since the
// point is to make growth deliberate.
export const maxSkillLines = 125;
export const maxRuleLines = 150;

// Collect every `<subdir>/<name>.md` path a SKILL.md refers to. Template
// placeholders such as `references/<lang>.md` contain `<`, which is outside
// the character class, so they are simply ignored rather than treated as a
// real (missing) file.
function extractReferenced(source: string, pattern: RegExp): Set<string> {
  const names = new Set<string>();
  for (const match of source.matchAll(pattern)) {
    names.add(match[1]);
  }
  return names;
}

// Compare the `<name>.md` files present in `<skillDir>/<subdir>` against the
// set referenced by SKILL.md, appending an error for every missing reference
// and every orphaned file.
function checkSubdir(
  root: string,
  skill: SkillRef,
  subdir: string,
  referenced: Set<string>,
  errors: string[],
): void {
  const dir = join(root, skill.dir, subdir);
  const fileSet = new Set<string>();
  for (const entry of sortedEntries(dir) ?? []) {
    if (!entry.name.endsWith(".md")) {
      continue;
    }
    fileSet.add(entry.name.slice(0, -".md".length));
    try {
      const lines = countLines(readFileSync(join(dir, entry.name), "utf8"));
      if (lines > maxRuleLines) {
        errors.push(
          `${skill.dir}: ${subdir}/${entry.name} is ${lines} lines (max ${maxRuleLines}) — split it or trim the examples`,
        );
      }
    } catch {
      // Unreadable files are skipped, as a missing directory is.
    }
  }

  for (const name of [...referenced].sort()) {
    if (!fileSet.has(name)) {
      errors.push(
        `${skill.dir}: references \`${subdir}/${name}.md\` which does not exist`,
      );
    }
  }
  for (const name of [...fileSet].sort()) {
    if (!referenced.has(name)) {
      errors.push(
        `${skill.dir}: \`${subdir}/${name}.md\` is never referenced in SKILL.md (orphan)`,
      );
    }
  }
}

// frontmatterEnd returns the offset of the `\n---\n` that closes a leading
// frontmatter block, or -1 when the document has none.
export function frontmatterEnd(source: string): number {
  if (!source.startsWith("---\n")) {
    return -1;
  }
  return source.indexOf("\n---\n", 3);
}

type Frontmatter = {
  fields: Record<string, unknown>;
  error?: string;
};

// parseFrontmatter reads a SKILL.md's YAML frontmatter. Returns null when the
// document has no frontmatter block.
function parseFrontmatter(source: string): Frontmatter | null {
  const end = frontmatterEnd(source);
  if (end < 0) {
    return null;
  }
  try {
    const value: unknown = parseYaml(source.slice(4, end + 1));
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return { fields: {} };
    }
    return { fields: value as Record<string, unknown> };
  } catch (error) {
    return { fields: {}, error: errorMessage(error).split("\n")[0] };
  }
}

// scalarField reads a frontmatter value as trimmed text; a missing key, a
// null, or a nested structure all count as empty.
function scalarField(fields: unknown, key: string): string {
  if (fields === null || typeof fields !== "object") {
    return "";
  }
  const value = (fields as Record<string, unknown>)[key];
  if (value === null || value === undefined || typeof value === "object") {
    return "";
  }
  return String(value).trim();
}

// Every skill must carry the portable Agent Skills metadata that non-Claude
// distribution channels actually read: `name`/`description` (universal),
// `license` and `compatibility` (spec-optional but repo-mandatory), and
// `metadata.short-description` — the only field beyond name/description that
// Codex's skill loader parses. The Claude-only fields (`model`, `effort`,
// `context`, `agent`) are deliberately unchecked; other clients ignore them.
// The site's own `metadata` fields are checked in validateSiteMetadata.
function validateFrontmatter(
  skill: SkillRef,
  source: string,
  errors: string[],
): void {
  const report = (message: string) => {
    errors.push(`${skill.dir}: ${message}`);
  };

  const frontmatter = parseFrontmatter(source);
  if (frontmatter === null) {
    report("SKILL.md has no YAML frontmatter block");
    return;
  }
  if (frontmatter.error !== undefined) {
    report(`frontmatter is not valid YAML (${frontmatter.error})`);
    return;
  }
  const { fields } = frontmatter;

  const name = scalarField(fields, "name");
  if (name === "") {
    report("frontmatter missing `name`");
  } else if (name !== skill.name) {
    report(`frontmatter \`name: ${name}\` does not match directory name`);
  } else if (byteLength(name) > maxSkillNameLen || !skillNameRE.test(name)) {
    report(`frontmatter \`name: ${name}\` is not a valid Agent Skills name`);
  }

  const description = scalarField(fields, "description");
  if (description === "") {
    report("frontmatter missing `description`");
  } else if (byteLength(description) > maxDescriptionLen) {
    report(
      `frontmatter \`description\` is ${byteLength(description)} characters (max ${maxDescriptionLen})`,
    );
  }

  if (scalarField(fields, "license") === "") {
    report("frontmatter missing `license`");
  }

  const compatibility = scalarField(fields, "compatibility");
  if (compatibility === "") {
    report("frontmatter missing `compatibility`");
  } else if (byteLength(compatibility) > maxCompatibilityLen) {
    report(
      `frontmatter \`compatibility\` is ${byteLength(compatibility)} characters (max ${maxCompatibilityLen})`,
    );
  }

  if (scalarField(fields.metadata, "short-description") === "") {
    report("frontmatter missing `metadata.short-description`");
  }

  validateSiteMetadata(fields.metadata, report);
}

const allowedGoals = new Set<string>(goals);
const allowedAudiences = new Set<string>(audiences);

// The directory site lists each skill under a plain-language title, one goal,
// and the audiences it is for. They live in the spec's string-only `metadata`
// map, so `audience` is a comma-separated list.
function validateSiteMetadata(
  metadata: unknown,
  report: (message: string) => void,
): void {
  // siteField reads a site key as text, reporting a missing or non-string
  // value: the spec's `metadata` maps strings to strings, and the site's
  // loader accepts strings only.
  const siteField = (key: string): string => {
    const value =
      metadata !== null && typeof metadata === "object"
        ? (metadata as Record<string, unknown>)[key]
        : undefined;
    if (value === null || value === undefined) {
      report(`frontmatter missing \`metadata.${key}\``);
      return "";
    }
    if (typeof value !== "string") {
      report(`frontmatter \`metadata.${key}\` must be a string`);
      return "";
    }
    if (value.trim() === "") {
      report(`frontmatter missing \`metadata.${key}\``);
    }
    return value.trim();
  };

  siteField("title");

  const goal = siteField("goal");
  if (goal !== "" && !allowedGoals.has(goal)) {
    report(
      `frontmatter \`metadata.goal: ${goal}\` is not one of ${goals.join(", ")}`,
    );
  }

  const audience = siteField("audience");
  if (audience === "") {
    return;
  }
  const seen = new Set<string>();
  for (const value of audience.split(",").map((part) => part.trim())) {
    if (!allowedAudiences.has(value)) {
      report(
        `frontmatter \`metadata.audience\` has \`${value}\`, not one of ${audiences.join(", ")}`,
      );
    } else if (seen.has(value)) {
      report(`frontmatter \`metadata.audience\` lists \`${value}\` twice`);
    }
    seen.add(value);
  }
}

// countLines matches `wc -l` for newline-terminated files.
export function countLines(source: string): number {
  return source.replace(/\n+$/, "").split("\n").length;
}

// Flag phrasing that tells the agent to read every rule file up front, which
// loads a skill's whole rules/ directory on every invocation.
function checkEagerLoad(
  skill: SkillRef,
  source: string,
  errors: string[],
): void {
  for (const [index, line] of source.split("\n").entries()) {
    if (eagerLoadRE.test(line)) {
      errors.push(
        `${skill.dir}: SKILL.md:${index + 1} instructs an unconditional read of all rule files — reference each rule where the workflow needs it`,
      );
    }
  }
}

// SKILL.md must exist, carry the portable frontmatter checked in
// validateFrontmatter, stay within maxSkillLines, avoid eager-load phrasing,
// and have its referenced `rules/*.md` and `references/*.md` files resolve
// (with none left orphaned).
export function validateSkill(
  root: string,
  skill: SkillRef,
  errors: string[],
): void {
  const skillFile = join(root, skill.dir, "SKILL.md");
  if (!existsSync(skillFile)) {
    errors.push(`${skill.dir}: missing SKILL.md`);
    return;
  }

  let source: string;
  try {
    source = readFileSync(skillFile, "utf8");
  } catch (error) {
    errors.push(`${skill.dir}: ${errorMessage(error)}`);
    return;
  }

  validateFrontmatter(skill, source, errors);
  checkEagerLoad(skill, source, errors);
  const lines = countLines(source);
  if (lines > maxSkillLines) {
    errors.push(
      `${skill.dir}: SKILL.md is ${lines} lines (max ${maxSkillLines}) — move detail into rules/ or references/`,
    );
  }
  checkSubdir(
    root,
    skill,
    "rules",
    extractReferenced(source, rulesRefRE),
    errors,
  );
  checkSubdir(
    root,
    skill,
    "references",
    extractReferenced(source, referencesRefRE),
    errors,
  );
}
