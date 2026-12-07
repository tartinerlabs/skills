// The Claude Code mods under mods/.

import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  claudeMarketplace,
  modsDir,
  readJSON,
  sortedEntries,
  stringField,
} from "./shared.ts";
import {
  listNames,
  marketplaceEntries,
  objectField,
  readJSONQuietly,
  readText,
  sameList,
} from "./synced-copies.ts";

const modsReadmeRowRE = /^\|[^|\n]*\|\s*\[([a-z0-9-]+)\]\(#/gm;

// Each mod (a mods/<name>/ with a Claude plugin manifest) must be listed in the
// Claude marketplace, versioned by release-please, and have a row in the mods
// README table, and nothing may be listed that no longer exists. A mod's
// marketplace description is deliberately shorter than its plugin.json one:
// the site shows the first as the summary and the second as the page lead.
export function validateMods(root: string, errors: string[]): void {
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
