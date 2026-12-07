// Collection plugins: their root manifests, their skill lists and their
// containment.

import { join, relative } from "node:path";
import type { Collection } from "@repo/catalog";
import {
  agentPluginManifest,
  agentPluginSchema,
  collectionSkillsDir,
  compareStrings,
  marketplaces,
  pluginManifests,
  readJSON,
  type SkillRef,
  sortedEntries,
  stringField,
  toSlash,
  walk,
} from "./shared.ts";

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

export function validatePlugins(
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

// Collection plugins must hold exactly their assigned skills as real
// directories, and each skill must belong to exactly one collection so a
// newly added skill cannot silently ship in none (or two) of the plugins.
// Returns the skills found, sorted by directory, for the per-skill checks.
export function validateCollections(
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
export function validateContainment(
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
