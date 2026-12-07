// Paths, shared constants and file helpers used by every check.

import { type Dirent, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { collections } from "@repo/catalog";

// Each collection carries a root `plugin.json` per the Agent Plugins spec
// (agent-plugins.org). 1.0.0 is pinned deliberately: it is the only version
// Codex accepts, and a client must reject a version it does not support.
export const agentPluginSchema =
  "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";

export function agentPluginManifest(name: string): string {
  return `plugins/${name}/plugin.json`;
}

export function collectionSkillsDir(name: string): string {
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

export function channelManifests(name: string): string[] {
  return channels.map((channel) => `plugins/${name}/${channel}/plugin.json`);
}

// The skills.sh grouping file, which repeats each collection's description
// and skill list.
export const skillsShFile = "skills.sh.json";

// The Agent Plugins extension namespace Codex reads from the root plugin.json.
export const codexExtension = "com.openai";

// The Claude marketplace is the only one that lists the Claude-only mods.
export const claudeMarketplace = ".claude-plugin/marketplace.json";

export const modsDir = "mods";

// A skill's name plus its directory relative to the repo root, used both to
// read it and to label every error about it.
export type SkillRef = {
  name: string;
  dir: string;
};

// Marketplace manifests distributed alongside the plugin manifests.
export const marketplaces = [
  ".claude-plugin/marketplace.json",
  ".cursor-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

// Lengths are measured in UTF-8 bytes, so a limit is never looser than the
// spec's character count.
export function byteLength(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

export function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function toSlash(path: string): string {
  return path.split(sep).join("/");
}

export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortedEntries(dir: string): Dirent[] | null {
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
export function walk(
  dir: string,
  visit: (path: string, entry: Dirent) => void,
): void {
  for (const entry of sortedEntries(dir) ?? []) {
    const path = join(dir, entry.name);
    visit(path, entry);
    if (entry.isDirectory()) {
      walk(path, visit);
    }
  }
}

export function readJSON(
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

export function stringField(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function collectFiles(dir: string, extensions: string[]): string[] {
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
