// Copies of a collection's identity and skill list must equal their owner.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Collection } from "@repo/catalog";
import {
  agentPluginManifest,
  channelManifests,
  claudeMarketplace,
  codexExtension,
  marketplaces,
  modsDir,
  readJSON,
  skillsShFile,
  stringField,
} from "./shared.ts";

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
export function sameList(a: string[], b: string[]): boolean {
  return sameValue([...a].sort(), [...b].sort());
}

export function listNames(names: Iterable<string>): string {
  return [...names].sort().join(", ") || "none";
}

// Read a file another check has already reported on, without reporting again.
export function readJSONQuietly(
  root: string,
  relPath: string,
): Record<string, unknown> | null {
  return readJSON(root, relPath, []);
}

export function readText(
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

export function objectField(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

type MarketplaceEntry = { name: string; source: string; description?: string };

// Codex writes a local source as `{ source: "local", path }`; Claude and
// Cursor write the path string.
export function marketplaceEntries(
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
export function validateSyncedCopies(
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

// Plugins that live in another repository and are here as a submodule. That
// repository checks them, so they are not collections.
const submoduleSources = new Set(["./plugins/app-store-cli/skills"]);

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
      if (
        entry.source.startsWith("./plugins/") &&
        !names.has(entry.name) &&
        !submoduleSources.has(entry.source)
      ) {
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
