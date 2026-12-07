// validate-skills checks the repository's skill structure, plugin manifests,
// plugin-root containment, and GitHub Action pinning discipline.
//
// Run from the repo root: pnpm validate

import { type Dirent, existsSync, readdirSync, readFileSync } from "node:fs";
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

// The per-channel manifest folders inside each collection plugin.
// Codex has no folder of its own: it reads the root plugin.json, with its
// display text and logo under `extensions["com.openai"].interface`.
const channels = [".claude-plugin", ".cursor-plugin", ".antigravity-plugin"];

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

  for (const plugin of plugins) {
    manifests.push(...channelManifests(plugin));
    manifests.push(`plugins/${plugin}/package.json`);
  }
  return manifests;
}

function channelManifests(name: string): string[] {
  return channels.map((channel) => `plugins/${name}/${channel}/plugin.json`);
}

// The skills.sh grouping file, which repeats each collection's description
// and skill list.
export const skillsShFile = "skills.sh.json";

// The Agent Plugins extension namespace Codex reads from the root plugin.json.
export const codexExtension = "com.openai";

// The Claude marketplace is the only one that lists the Claude-only mods.
const claudeMarketplace = ".claude-plugin/marketplace.json";

export const modsDir = "mods";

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
// point is to make growth deliberate.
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

// Fields a per-channel manifest or package.json may repeat from the root
// plugin.json. Each copy is optional, but where one is present it must equal
// the root's value: the root manifest owns the collection's identity.
const identityFields = [
  "description",
  "homepage",
  "repository",
  "license",
  "keywords",
];

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function withoutFullStop(text: string): string {
  return text.trim().replace(/\.$/, "");
}

// sameSet ignores repeats: README tables may link a skill again in prose.
function sameSet(a: Iterable<string>, b: Iterable<string>): boolean {
  const left = [...new Set(a)].sort();
  const right = [...new Set(b)].sort();
  return sameValue(left, right);
}

// sameList counts repeats: a list entry written twice is itself drift.
function sameList(a: string[], b: string[]): boolean {
  return sameValue([...a].sort(), [...b].sort());
}

function listNames(names: Iterable<string>): string {
  return [...names].sort().join(", ") || "none";
}

// Read a file another check has already reported on, without reporting again.
function readJSONQuietly(
  root: string,
  relPath: string,
): Record<string, unknown> | null {
  return readJSON(root, relPath, []);
}

function readText(
  root: string,
  relPath: string,
  errors: string[],
): string | null {
  try {
    return readFileSync(join(root, relPath), "utf8");
  } catch {
    errors.push(`${relPath}: not found`);
    return null;
  }
}

function objectField(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

type MarketplaceEntry = { name: string; source: string; description?: string };

// Codex writes a local source as `{ source: "local", path }`; Claude and
// Cursor write the path string.
function marketplaceEntries(
  marketplace: Record<string, unknown>,
): MarketplaceEntry[] {
  const plugins = Array.isArray(marketplace.plugins) ? marketplace.plugins : [];
  return plugins.map((plugin) => {
    const entry = objectField(plugin);
    const source =
      typeof entry.source === "string"
        ? entry.source
        : stringField(objectField(entry.source).path);
    return {
      name: stringField(entry.name),
      source,
      description:
        typeof entry.description === "string" ? entry.description : undefined,
    };
  });
}

// Every copy of a collection's identity must match its root plugin.json:
// the channel manifests and package.json, the marketplace entries, the
// skills.sh grouping, the plugin README's lead and skill table, the Codex
// interface text, and the root README's skill table.
function validateSyncedCopies(
  root: string,
  colls: Collection[],
  errors: string[],
): void {
  const rootManifests = new Map<string, Record<string, unknown>>();
  for (const coll of colls) {
    const manifest = readJSONQuietly(root, agentPluginManifest(coll.name));
    if (manifest !== null) {
      rootManifests.set(coll.name, manifest);
    }
  }

  for (const coll of colls) {
    const owner = rootManifests.get(coll.name);
    if (owner === undefined) {
      continue;
    }
    const ownerPath = agentPluginManifest(coll.name);
    const copies = [
      ...channelManifests(coll.name),
      `plugins/${coll.name}/package.json`,
    ];
    for (const copyPath of copies) {
      const copy = readJSONQuietly(root, copyPath);
      if (copy === null) {
        continue;
      }
      const name = copyPath.endsWith("package.json")
        ? `tartinerlabs-${coll.name}`
        : coll.name;
      if (stringField(copy.name) !== name) {
        errors.push(`${copyPath}: \`name\` must be \`${name}\``);
      }
      for (const field of identityFields) {
        if (field in copy && !sameValue(copy[field], owner[field])) {
          errors.push(
            `${copyPath}: \`${field}\` differs from ${ownerPath} — copy it from there`,
          );
        }
      }
      // Cursor's author carries an email in place of the URL, so each author
      // field is compared only where the copy has it.
      for (const key of ["name", "url"]) {
        const value = objectField(copy.author)[key];
        if (value !== undefined && value !== objectField(owner.author)[key]) {
          errors.push(
            `${copyPath}: \`author.${key}\` differs from ${ownerPath} — copy it from there`,
          );
        }
      }
    }
  }

  validateMarketplaceEntries(root, colls, rootManifests, errors);
  validateSkillsSh(root, colls, rootManifests, errors);
  validateCollectionText(root, colls, rootManifests, errors);
  validateRootReadme(root, colls, errors);
}

function validateMarketplaceEntries(
  root: string,
  colls: Collection[],
  rootManifests: Map<string, Record<string, unknown>>,
  errors: string[],
): void {
  const names = new Set(colls.map((coll) => coll.name));
  for (const marketplacePath of marketplaces) {
    const marketplace = readJSONQuietly(root, marketplacePath);
    if (marketplace === null) {
      continue;
    }
    const entries = marketplaceEntries(marketplace);
    for (const coll of colls) {
      const matches = entries.filter((entry) => entry.name === coll.name);
      if (matches.length !== 1) {
        errors.push(
          `${marketplacePath}: lists \`${coll.name}\` ${matches.length} times, want once`,
        );
        continue;
      }
      const [entry] = matches;
      const source = `./plugins/${coll.name}`;
      if (entry.source !== source) {
        errors.push(
          `${marketplacePath}: \`${coll.name}\` source is \`${entry.source}\`, want \`${source}\``,
        );
      }
      const description = stringField(
        rootManifests.get(coll.name)?.description,
      );
      if (
        entry.description !== undefined &&
        description !== "" &&
        entry.description !== description
      ) {
        errors.push(
          `${marketplacePath}: \`${coll.name}\` description differs from ${agentPluginManifest(coll.name)} — copy it from there`,
        );
      }
    }
    for (const entry of entries) {
      if (entry.source.startsWith("./plugins/") && !names.has(entry.name)) {
        errors.push(
          `${marketplacePath}: \`${entry.name}\` is not in the collections table`,
        );
      }
      if (
        entry.source.startsWith(`./${modsDir}/`) &&
        marketplacePath !== claudeMarketplace
      ) {
        errors.push(
          `${marketplacePath}: lists the mod \`${entry.name}\` — mods are Claude Code only`,
        );
      }
    }
  }
}

// skills.sh groups the skills by collection: one grouping per collection,
// titled with its name, holding exactly the collection's skills.
function validateSkillsSh(
  root: string,
  colls: Collection[],
  rootManifests: Map<string, Record<string, unknown>>,
  errors: string[],
): void {
  const file = readJSON(root, skillsShFile, errors);
  if (file === null) {
    return;
  }
  const groupings = (Array.isArray(file.groupings) ? file.groupings : []).map(
    objectField,
  );
  const names = new Set(colls.map((coll) => coll.name));
  for (const grouping of groupings) {
    const title = stringField(grouping.title);
    if (!names.has(title.toLowerCase())) {
      errors.push(
        `${skillsShFile}: grouping \`${title}\` is not a collection in the collections table`,
      );
    }
  }
  for (const coll of colls) {
    const matches = groupings.filter(
      (group) => stringField(group.title).toLowerCase() === coll.name,
    );
    if (matches.length !== 1) {
      errors.push(
        `${skillsShFile}: has ${matches.length} groupings for \`${coll.name}\`, want one`,
      );
      continue;
    }
    const [grouping] = matches;
    const skills = (Array.isArray(grouping.skills) ? grouping.skills : []).map(
      stringField,
    );
    const expected = coll.skills.map((skill) => skill.name);
    if (!sameList(skills, expected)) {
      errors.push(
        `${skillsShFile}: \`${coll.name}\` grouping lists ${listNames(skills)}, want ${listNames(expected)}`,
      );
    }
    const description = stringField(rootManifests.get(coll.name)?.description);
    if (
      typeof grouping.description === "string" &&
      description !== "" &&
      withoutFullStop(grouping.description) !== withoutFullStop(description)
    ) {
      errors.push(
        `${skillsShFile}: \`${coll.name}\` description differs from ${agentPluginManifest(coll.name)} — copy it from there`,
      );
    }
  }
}

const readmeSkillLinkRE = /\]\(skills\/([a-z0-9-]+)\)/g;
const rootReadmeSkillLinkRE =
  /\]\(plugins\/([a-z0-9-]+)\/skills\/([a-z0-9-]+)\)/g;
const codexSkillListRE = /Includes (\d+) skills?: ([^\n]*?)\.?$/m;

// A plugin README opens with the collection's description and lists its
// skills in a table; the Codex interface text repeats both.
function validateCollectionText(
  root: string,
  colls: Collection[],
  rootManifests: Map<string, Record<string, unknown>>,
  errors: string[],
): void {
  for (const coll of colls) {
    const description = stringField(rootManifests.get(coll.name)?.description);
    const expected = coll.skills.map((skill) => skill.name);

    const readmePath = `plugins/${coll.name}/README.md`;
    const readme = readText(root, readmePath, errors);
    if (readme !== null) {
      const lead = readme.split("\n\n")[1] ?? "";
      if (
        description !== "" &&
        withoutFullStop(lead) !== withoutFullStop(description)
      ) {
        errors.push(
          `${readmePath}: the opening line differs from the description in ${agentPluginManifest(coll.name)}`,
        );
      }
      const listed = [...readme.matchAll(readmeSkillLinkRE)].map(
        (match) => match[1],
      );
      if (!sameSet(listed, expected)) {
        errors.push(
          `${readmePath}: skills table lists ${listNames(listed)}, want ${listNames(expected)}`,
        );
      }
    }

    const owner = rootManifests.get(coll.name);
    if (owner === undefined) {
      continue;
    }
    const ownerPath = agentPluginManifest(coll.name);
    const codexPath = `${ownerPath} \`extensions["${codexExtension}"].interface\``;
    const codex = objectField(
      objectField(objectField(owner.extensions)[codexExtension]).interface,
    );
    if (Object.keys(codex).length === 0) {
      errors.push(
        `${codexPath}: missing — Codex takes the plugin's display name, text and logo from it`,
      );
      continue;
    }
    if (codex.websiteURL !== undefined && codex.websiteURL !== owner.homepage) {
      errors.push(`${codexPath}: \`websiteURL\` differs from \`homepage\``);
    }
    const longDescription = stringField(codex.longDescription);
    if (longDescription === "") {
      continue;
    }
    if (
      description !== "" &&
      withoutFullStop(longDescription.split("\n\n")[0]) !==
        withoutFullStop(description)
    ) {
      errors.push(
        `${codexPath}: \`longDescription\` does not open with the description in ${agentPluginManifest(coll.name)}`,
      );
    }
    const match = longDescription.match(codexSkillListRE);
    if (match === null) {
      errors.push(
        `${codexPath}: \`longDescription\` must list the skills as \`Includes N skills: a, b.\``,
      );
      continue;
    }
    const listed = match[2].split(",").map((name) => name.trim());
    if (Number(match[1]) !== expected.length || !sameList(listed, expected)) {
      errors.push(
        `${codexPath}: \`longDescription\` lists ${match[1]} skills (${listNames(listed)}), want ${expected.length} (${listNames(expected)})`,
      );
    }
  }
}

function validateRootReadme(
  root: string,
  colls: Collection[],
  errors: string[],
): void {
  const readme = readText(root, "README.md", errors);
  if (readme === null) {
    return;
  }
  const listed = [...readme.matchAll(rootReadmeSkillLinkRE)].map(
    (match) => `${match[1]}/${match[2]}`,
  );
  const expected = colls.flatMap((coll) =>
    coll.skills.map((skill) => `${coll.name}/${skill.name}`),
  );
  if (!sameSet(listed, expected)) {
    const missing = expected.filter((skill) => !listed.includes(skill));
    const extra = listed.filter((skill) => !expected.includes(skill));
    errors.push(
      `README.md: skills table is out of step with the collections table (missing: ${listNames(missing)}; not in a collection: ${listNames(extra)})`,
    );
  }
}

const modsReadmeRowRE = /^\|[^|\n]*\|\s*\[([a-z0-9-]+)\]\(#/gm;

// Each mod (a mods/<name>/ with a Claude plugin manifest) must be listed in the
// Claude marketplace, versioned by release-please, and have a row in the mods
// README table, and nothing may be listed that no longer exists. A mod's
// marketplace description is deliberately shorter than its plugin.json one:
// the site shows the first as the summary and the second as the page lead.
function validateMods(root: string, errors: string[]): void {
  const mods = (sortedEntries(join(root, modsDir)) ?? [])
    .filter(
      (entry) =>
        entry.isDirectory() &&
        existsSync(
          join(root, modsDir, entry.name, ".claude-plugin/plugin.json"),
        ),
    )
    .map((entry) => entry.name);

  const marketplace = readJSONQuietly(root, claudeMarketplace);
  if (marketplace !== null) {
    const listed = marketplaceEntries(marketplace)
      .filter((entry) => entry.source.startsWith(`./${modsDir}/`))
      .map((entry) => {
        const want = `./${modsDir}/${entry.name}`;
        if (entry.source !== want) {
          errors.push(
            `${claudeMarketplace}: \`${entry.name}\` source is \`${entry.source}\`, want \`${want}\``,
          );
        }
        return entry.name;
      });
    if (!sameList(listed, mods)) {
      errors.push(
        `${claudeMarketplace}: lists mods ${listNames(listed)}, want ${listNames(mods)}`,
      );
    }
  }

  if (mods.length === 0) {
    return;
  }

  const releaseManifest = readJSONQuietly(
    root,
    ".release-please-manifest.json",
  );
  const expectedVersion = stringField(releaseManifest?.[modsDir]);
  if (releaseManifest !== null && expectedVersion === "") {
    errors.push(
      `.release-please-manifest.json: missing \`${modsDir}\` version`,
    );
  }
  const config = readJSON(root, "release-please-config.json", errors);
  const modsPackage = objectField(objectField(config?.packages)[modsDir]);
  const synced = new Set(
    (Array.isArray(modsPackage["extra-files"])
      ? modsPackage["extra-files"]
      : []
    )
      .map(objectField)
      .filter((file) => file.type === "json" && file.jsonpath === "$.version")
      .map((file) => stringField(file.path)),
  );
  for (const mod of mods) {
    const manifestPath = `${modsDir}/${mod}/.claude-plugin/plugin.json`;
    if (config !== null && !synced.has(`${mod}/.claude-plugin/plugin.json`)) {
      errors.push(
        `release-please-config.json: \`${manifestPath}\` is missing from the mods package's extra-files`,
      );
    }
    const manifest = readJSON(root, manifestPath, errors);
    const version = stringField(manifest?.version);
    if (
      manifest !== null &&
      expectedVersion !== "" &&
      version !== expectedVersion
    ) {
      errors.push(
        `${manifestPath}: version \`${version}\` does not match .release-please-manifest.json \`${expectedVersion}\``,
      );
    }
  }

  const modManifests = new Set(
    mods.map((mod) => `${mod}/.claude-plugin/plugin.json`),
  );
  for (const path of [...synced].sort()) {
    if (!modManifests.has(path)) {
      errors.push(
        `release-please-config.json: the mods package's extra-files lists \`${path}\`, which is not a mod`,
      );
    }
  }

  const readmePath = `${modsDir}/README.md`;
  const readme = readText(root, readmePath, errors);
  if (readme !== null) {
    const rows = [...readme.matchAll(modsReadmeRowRE)].map((match) => match[1]);
    if (!sameList(rows, mods)) {
      errors.push(
        `${readmePath}: mods table lists ${listNames(rows)}, want ${listNames(mods)}`,
      );
    }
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
  validateSyncedCopies(root, colls, errors);
  validateMods(root, errors);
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
