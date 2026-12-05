// validate-skills checks the repository's skill structure, plugin manifests,
// plugin-root containment, and GitHub Action pinning discipline.
//
// Run from the repo root: pnpm validate

import {
  type Dirent,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  statSync,
} from "node:fs";
import { join, relative, sep } from "node:path";
import { audiences, type Collection, collections, goals } from "@repo/catalog";
import { parse as parseYaml } from "yaml";

export { type Collection, collections };

// Each collection carries a root `plugin.json` per the Agent Plugins spec
// (agent-plugins.org). 1.0.0 is pinned deliberately: it is the only version
// Codex accepts, and a client must reject a version it does not support.
export const agentPluginSchema =
  "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";

// The spec's manifest schema is closed — anything client-specific belongs
// under `extensions` or in the per-channel manifests.
const agentPluginFields = new Set([
  "$schema",
  "name",
  "version",
  "description",
  "author",
  "homepage",
  "repository",
  "license",
  "keywords",
  "extensions",
]);

export function agentPluginManifest(name: string): string {
  return `plugins/${name}/plugin.json`;
}

function collectionSkillsDir(name: string): string {
  return `plugins/${name}/skills`;
}

// Plugin manifests whose `version` release-please keeps in sync with the
// released version (via `extra-files` in release-please-config.json).
export const pluginManifests: string[] = manifestPaths();

function manifestPaths(): string[] {
  const plugins: string[] = [];
  const manifests: string[] = [];
  for (const coll of collections) {
    plugins.push(coll.name);
    manifests.push(agentPluginManifest(coll.name));
  }
  plugins.push("xcode-skills");

  for (const plugin of plugins) {
    for (const channel of [
      ".codex-plugin",
      ".claude-plugin",
      ".cursor-plugin",
      ".antigravity-plugin",
    ]) {
      manifests.push(`plugins/${plugin}/${channel}/plugin.json`);
    }
  }
  return manifests;
}

// A skill's name plus its directory relative to the repo root, used both to
// read it and to label every error about it.
type SkillRef = {
  name: string;
  dir: string;
};

// Marketplace manifests distributed alongside the plugin manifests.
export const marketplaces = [
  ".claude-plugin/marketplace.json",
  ".cursor-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

// The xcode-skills wrapper exposes the untouched Xcode export through one
// `skills` symlink, whose exact destination is checked.
const wrapperSymlinks = [
  { path: "plugins/xcode-skills/skills", target: "../../xcode-skills" },
];

// `xcode-skills/` is a generated Xcode export — its skill content is
// deliberately excluded from the rules checks below. Only the
// `plugins/xcode-skills` manifests (in pluginManifests) are validated.
const actionPinningRule =
  "plugins/workflow/skills/github-actions/rules/action-pinning.md";

const actionUseRE =
  /\buses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)@([^\s`]+)/g;
const fullCommitShaRE = /^[a-f0-9]{40}$/i;
const refCommentRE = /^\s+#\s+\S/;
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
// point is to make growth deliberate. Scoped to collection skills: the generated
// xcode-skills/ export carries much larger Apple-authored files.
export const maxSkillLines = 125;
export const maxRuleLines = 150;

// Thresholds for the cross-skill duplicate-block check. Below these a repeated
// block is a shared command or a table row, not a duplicated instruction.
//
// dupMinLines is what keeps the check honest. The target is copy-pasted policy
// and report templates — multi-line blocks. Two skills stating the same
// one-line fact ("detect the package manager from the lockfile") are sharing
// vocabulary, not duplicating an instruction, and they cannot factor it out
// anyway: each skill ships on its own.
const dupMinChars = 80;
const dupMinTokens = 12;
const dupMinLines = 3;

// Lengths are measured in UTF-8 bytes, so a limit is never looser than the
// spec's character count.
function byteLength(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function toSlash(path: string): string {
  return path.split(sep).join("/");
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortedEntries(dir: string): Dirent[] | null {
  try {
    return readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      compareStrings(a.name, b.name),
    );
  } catch {
    return null;
  }
}

// Visit every entry under `dir` in lexical order, depth first. Symlinks are
// reported but never followed.
function walk(dir: string, visit: (path: string, entry: Dirent) => void): void {
  for (const entry of sortedEntries(dir) ?? []) {
    const path = join(dir, entry.name);
    visit(path, entry);
    if (entry.isDirectory()) {
      walk(path, visit);
    }
  }
}

function readJSON(
  root: string,
  relPath: string,
  errors: string[],
): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(
      readFileSync(join(root, relPath), "utf8"),
    );
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("expected a JSON object");
    }
    return value as Record<string, unknown>;
  } catch (error) {
    errors.push(`${relPath}: not valid JSON (${errorMessage(error)})`);
    return null;
  }
}

function stringField(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function collectFiles(dir: string, extensions: string[]): string[] {
  const files: string[] = [];
  walk(dir, (path, entry) => {
    if (entry.isDirectory()) {
      return;
    }
    if (extensions.some((extension) => entry.name.endsWith(extension))) {
      files.push(path);
    }
  });
  return files;
}

function checkActionUses(
  root: string,
  file: string,
  source: string,
  errors: string[],
): void {
  const relPath = toSlash(relative(root, file));
  let allowMutableExample = false;

  for (const [index, line] of source.split("\n").entries()) {
    if (relPath === actionPinningRule && line.startsWith("### ")) {
      allowMutableExample = line === "### Incorrect";
    }

    for (const match of line.matchAll(actionUseRE)) {
      const action = match[1];
      const ref = match[2];
      if (allowMutableExample || ref === "<full-SHA>") {
        continue;
      }

      const location = `${relPath}:${index + 1}`;
      if (!fullCommitShaRE.test(ref)) {
        errors.push(
          `${location}: \`${action}@${ref}\` must use a full 40-character commit SHA`,
        );
        continue;
      }

      const remainder = line.slice(match.index + match[0].length);
      if (!refCommentRE.test(remainder)) {
        errors.push(
          `${location}: \`${action}@${ref}\` must include a version or source-ref comment`,
        );
      }
    }
  }
}

function validateActionPinning(
  root: string,
  skills: SkillRef[],
  errors: string[],
): void {
  const files: string[] = [];
  for (const skill of skills) {
    files.push(...collectFiles(join(root, skill.dir), [".md"]));
  }
  files.push(
    ...collectFiles(join(root, ".github/workflows"), [".yml", ".yaml"]),
  );

  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, "utf8");
    } catch (error) {
      errors.push(`${file}: ${errorMessage(error)}`);
      continue;
    }
    checkActionUses(root, file, source, errors);
  }
}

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
function frontmatterEnd(source: string): number {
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
function validateSkill(root: string, skill: SkillRef, errors: string[]): void {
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

function validatePlugins(
  root: string,
  colls: Collection[],
  errors: string[],
): void {
  const releaseManifest = readJSON(
    root,
    ".release-please-manifest.json",
    errors,
  );
  const expectedVersion = stringField(releaseManifest?.["."]);
  if (expectedVersion === "") {
    errors.push(".release-please-manifest.json: missing `.` version");
  }

  for (const manifestPath of pluginManifests) {
    const manifest = readJSON(root, manifestPath, errors);
    if (manifest === null) {
      continue;
    }
    const version = stringField(manifest.version);
    if (version === "") {
      errors.push(`${manifestPath}: missing version field`);
    } else if (expectedVersion !== "" && version !== expectedVersion) {
      errors.push(
        `${manifestPath}: version \`${version}\` does not match .release-please-manifest.json \`${expectedVersion}\``,
      );
    }
  }

  for (const marketplacePath of marketplaces) {
    readJSON(root, marketplacePath, errors);
  }

  for (const coll of colls) {
    validateAgentPluginManifest(root, coll.name, errors);
  }
}

// Codex treats a root `plugin.json` as an Agent Plugins manifest and refuses
// to install the plugin when it does not validate, so the closed schema is
// enforced here rather than discovered at install time.
function validateAgentPluginManifest(
  root: string,
  name: string,
  errors: string[],
): void {
  const manifestPath = agentPluginManifest(name);
  const manifest = readJSON(root, manifestPath, errors);
  if (manifest === null) {
    return;
  }
  if (stringField(manifest.$schema) !== agentPluginSchema) {
    errors.push(
      `${manifestPath}: \`$schema\` must be \`${agentPluginSchema}\``,
    );
  }
  if (stringField(manifest.name) !== name) {
    errors.push(`${manifestPath}: \`name\` must be \`${name}\``);
  }
  for (const field of Object.keys(manifest).sort()) {
    if (!agentPluginFields.has(field)) {
      errors.push(
        `${manifestPath}: \`${field}\` is not an Agent Plugins manifest field — move it under \`extensions\` or a per-channel manifest`,
      );
    }
  }
}

function checkSymlink(
  root: string,
  linkPath: string,
  expectedTarget: string,
  errors: string[],
): void {
  const fullPath = join(root, linkPath);

  try {
    if (!lstatSync(fullPath).isSymbolicLink()) {
      errors.push(`${linkPath}: expected a symlink`);
      return;
    }
    const actualTarget = readlinkSync(fullPath);
    if (actualTarget !== expectedTarget) {
      errors.push(
        `${linkPath}: points at \`${actualTarget}\`, expected \`${expectedTarget}\``,
      );
      return;
    }
    if (!statSync(fullPath).isDirectory()) {
      errors.push(`${linkPath}: symlink target is not a directory`);
    }
  } catch {
    errors.push(`${linkPath}: broken or missing symlink`);
  }
}

function validateSymlinks(root: string, errors: string[]): void {
  for (const link of wrapperSymlinks) {
    checkSymlink(root, link.path, link.target, errors);
  }
}

// Collection plugins must hold exactly their assigned skills as real
// directories, and each skill must belong to exactly one collection so a
// newly added skill cannot silently ship in none (or two) of the plugins.
// Returns the skills found, sorted by directory, for the per-skill checks.
function validateCollections(
  root: string,
  colls: Collection[],
  errors: string[],
): SkillRef[] {
  const assigned = new Map<string, string>();
  for (const coll of colls) {
    for (const { name: skill, added } of coll.skills) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(added)) {
        errors.push(
          `collections: \`${skill}\` has added date \`${added}\`, want YYYY-MM-DD`,
        );
      }
      const previous = assigned.get(skill);
      if (previous !== undefined) {
        errors.push(
          `collections: \`${skill}\` assigned to both \`${previous}\` and \`${coll.name}\``,
        );
      }
      assigned.set(skill, coll.name);
    }
  }

  const skills: SkillRef[] = [];
  for (const coll of colls) {
    const skillsDir = collectionSkillsDir(coll.name);
    const entries = sortedEntries(join(root, skillsDir));
    if (entries === null) {
      errors.push(`${skillsDir}: directory not found`);
      continue;
    }
    const expected = new Set(coll.skills.map((skill) => skill.name));
    const present = new Set<string>();
    for (const entry of entries) {
      const dir = `${skillsDir}/${entry.name}`;
      present.add(entry.name);
      if (!expected.has(entry.name)) {
        errors.push(
          `${dir}: not part of the \`${coll.name}\` collection — add it to the collections table`,
        );
      } else if (entry.isSymbolicLink()) {
        // Reported by validateContainment.
      } else if (!entry.isDirectory()) {
        errors.push(`${dir}: expected a skill directory`);
      } else {
        skills.push({ name: entry.name, dir });
      }
    }
    for (const { name: skill } of coll.skills) {
      if (!present.has(skill)) {
        errors.push(
          `collections: lists \`${skill}\` which does not exist in ${skillsDir}/`,
        );
      }
    }
  }

  return skills.sort((a, b) => compareStrings(a.dir, b.dir));
}

// A collection plugin must not contain symlinks. Codex skips them when it
// copies the plugin into its cache (the skill silently vanishes), and Agent
// Plugins clients must reject any path that resolves outside the plugin root.
function validateContainment(
  root: string,
  colls: Collection[],
  errors: string[],
): void {
  for (const coll of colls) {
    walk(join(root, "plugins", coll.name), (path, entry) => {
      if (!entry.isSymbolicLink()) {
        return;
      }
      errors.push(
        `${toSlash(relative(root, path))}: symlink inside a plugin — commit the real file; Codex drops symlinks on install`,
      );
    });
  }
}

function tokens(block: string): string[] {
  return block.split(/\s+/).filter((token) => token !== "");
}

// normaliseBlock collapses whitespace runs so that reflowed copies of the same
// paragraph still compare equal. Case is kept: exact-after-normalisation is
// predictable, where fuzzy matching produces false positives faster than it
// finds real duplication.
function normaliseBlock(block: string): string {
  return tokens(block).join(" ");
}

// stripFences blanks out fenced code blocks, keeping line numbering intact.
//
// Prose is the target. Two skills legitimately quote the same command — the
// `pip-audit` invocation belongs in both the security audit and the Python
// dependency guide — and neither is a duplicated instruction.
function stripFences(source: string): string {
  const lines = source.split("\n");
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      lines[index] = "";
      continue;
    }
    if (inFence) {
      lines[index] = "";
    }
  }
  return lines.join("\n");
}

// Report prose blocks repeated verbatim across two different skills. Each skill
// ships independently (per collection, and individually via skills.sh), so
// shared text cannot be factored out — it has to be written once, in the skill
// that owns the rule.
//
// Only cross-skill repeats are errors. Within a single skill, repetition is
// often legitimate: the per-language references/ guides restate a caveat with
// local context on purpose.
//
// Two limitations to accept rather than engineer around. Only byte-identical
// blocks are caught, so a reworded near-duplicate (six report templates with
// different row labels) still needs a human eye. And fenced code is excluded,
// so a shared command is never reported. Both bounds keep the check quiet
// enough to be trusted; widening either produces false positives faster than
// true ones.
function validateDuplicateBlocks(
  root: string,
  skills: SkillRef[],
  errors: string[],
): void {
  const seen = new Map<string, { skill: string; where: string }>();

  for (const skill of skills) {
    const files = collectFiles(join(root, skill.dir), [".md"]).sort();
    for (const file of files) {
      let source: string;
      try {
        source = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      // Blank the frontmatter rather than cutting it, so reported line
      // numbers stay anchored to the real file. stripFences below does
      // the same for fenced code.
      const end = frontmatterEnd(source);
      if (end >= 0) {
        const cut = end + "\n---\n".length;
        source =
          "\n".repeat(countOccurrences(source.slice(0, cut), "\n")) +
          source.slice(cut);
      }

      source = stripFences(source);

      const relPath = relative(root, file);

      let lineNumber = 1;
      for (const block of source.split("\n\n")) {
        const startLine = lineNumber;
        lineNumber += countOccurrences(block, "\n") + 2;

        const normalised = normaliseBlock(block);
        if (
          byteLength(normalised) < dupMinChars ||
          tokens(normalised).length < dupMinTokens
        ) {
          continue;
        }
        if (block.trim().split("\n").length < dupMinLines) {
          continue;
        }

        const where = `${relPath}:${startLine}`;
        const first = seen.get(normalised);
        if (first === undefined) {
          seen.set(normalised, { skill: skill.name, where });
          continue;
        }
        if (first.skill === skill.name) {
          continue;
        }
        const excerpt = Array.from(normalised).slice(0, 60).join("");
        errors.push(
          `${where}: block duplicated from ${first.where} (${JSON.stringify(excerpt)}…) — keep one copy where the rule is defined`,
        );
      }
    }
  }
}

export function validate(root: string, colls: Collection[]): string[] {
  const errors: string[] = [];

  const skills = validateCollections(root, colls, errors);
  for (const skill of skills) {
    validateSkill(root, skill, errors);
  }

  validateDuplicateBlocks(root, skills, errors);
  validatePlugins(root, colls, errors);
  validateSymlinks(root, errors);
  validateContainment(root, colls, errors);
  validateActionPinning(root, skills, errors);

  return errors;
}

function main(): void {
  const root = process.argv[2] ?? ".";
  const errors = validate(root, collections);
  if (errors.length > 0) {
    console.error(
      `✖ Skill validation failed with ${errors.length} error(s):\n`,
    );
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }
  console.log("✓ Skill validation passed");
}

if (import.meta.main) {
  main();
}
