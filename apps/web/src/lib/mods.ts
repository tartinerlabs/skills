import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import {
  type IllustrationKind,
  illustrationTags,
  type ModImageView,
  manifestPathnameFor,
  modImagesHost,
  modImageViews,
} from "./mod-images";

// Reads the Claude Code mods straight from the repository at build time: the
// marketplace says which mods ship and in what order, each mod's plugin.json
// gives its name, description and settings, and mods/README.md says where it
// shows and what you see. Call it from prerendered routes only; these files
// are not part of the deployed server.

export type ModSetting = {
  key: string;
  title: string;
  description: string;
  // The values to choose from, when the setting has a fixed list.
  options: string[];
  // As text, "" when the setting starts empty.
  default: string;
};

// Where a mod does its job: the README table's "Works in" column. A mod that
// shows less in one of them still counts as both.
export const worksInValues = [
  "Terminal and desktop",
  "Terminal only",
  "Desktop only",
] as const;

export type WorksIn = (typeof worksInValues)[number];

// The same, one entry per place: a chip each on the site.
export type Place = "Terminal" | "Desktop";

const placesFor: Record<WorksIn, Place[]> = {
  "Terminal and desktop": ["Terminal", "Desktop"],
  "Terminal only": ["Terminal"],
  "Desktop only": ["Desktop"],
};

export type Mod = {
  name: string;
  title: string;
  // One line, from the marketplace: the index and the home page cards.
  summary: string;
  // The fuller description from plugin.json: the mod page lead.
  about: string;
  // The terminal, the desktop app or both, from the README's table.
  worksIn: WorksIn;
  places: Place[];
  // Where in Claude Code it shows, from the README's table, e.g. "Toast".
  shows: string[];
  // The first paragraph of the mod's README section, in Markdown.
  details: string;
  // The first sample of what it draws or says, from the README section.
  example: string | null;
  settings: ModSetting[];
  version: string;
  license: string;
  // The mod's notes in the README on GitHub.
  notesUrl: string;
};

// `next build` and the tests both run from apps/web.
const repoRoot = join(process.cwd(), "..", "..");

const readmeUrl =
  "https://github.com/tartinerlabs/skills/blob/main/mods/README.md";

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function required(value: string, field: string, mod: string): string {
  if (value === "") {
    throw new Error(`${mod}: no \`${field}\``);
  }
  return value;
}

// The README's table: one row per mod, `| icon | [name](#anchor) | works in
// | where | line |`. The link is the anchor of the mod's section on GitHub.
type TableRow = { anchor: string; worksIn: string; shows: string[] };

function readTable(readme: string): Map<string, TableRow> {
  const rows = new Map<string, TableRow>();
  for (const line of readme.split("\n")) {
    const row =
      /^\|[^|]*\|\s*\[([\w-]+)\]\((#[^)]*)\)\s*\|([^|]+)\|([^|]+)\|/.exec(line);
    if (
      row?.[1] !== undefined &&
      row[2] !== undefined &&
      row[3] !== undefined &&
      row[4] !== undefined
    ) {
      rows.set(row[1], {
        anchor: row[2],
        worksIn: row[3].trim(),
        shows: row[4].split(",").map((part) => part.trim()),
      });
    }
  }
  return rows;
}

function toWorksIn(value: string, mod: string): WorksIn {
  const worksIn = worksInValues.find((allowed) => allowed === value);
  if (worksIn === undefined) {
    throw new Error(
      `${mod}: unknown "Works in" \`${value}\` in mods/README.md`,
    );
  }
  return worksIn;
}

// The mod's README section runs from its `### <icon> <name>` heading to the
// next heading. Its first paragraph says what it does, and its first `text`
// block shows what you see.
function readSection(
  readme: string,
  name: string,
): { details: string; example: string | null } {
  const lines = readme.split("\n");
  const start = lines.findIndex(
    (line) => line.startsWith("### ") && line.split(" ").at(-1) === name,
  );
  if (start < 0) {
    throw new Error(`${name}: no section in mods/README.md`);
  }
  const end = lines.findIndex(
    (line, index) => index > start && /^#{1,3} /.test(line),
  );
  const body = lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
  const details = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .find((paragraph) => /^[A-Za-z]/.test(paragraph));
  const example = /^```text\n([\s\S]*?)^```/m.exec(body)?.[1]?.trimEnd();
  return {
    details: required(details ?? "", "README paragraph", name),
    example: example || null,
  };
}

function readSettings(config: unknown): ModSetting[] {
  if (config === null || typeof config !== "object") {
    return [];
  }
  return Object.entries(config as Record<string, unknown>).map(
    ([key, value]) => {
      const fields = (value ?? {}) as Record<string, unknown>;
      return {
        key,
        title: text(fields.title) || key,
        description: text(fields.description),
        options: Array.isArray(fields.options)
          ? fields.options.map(String)
          : [],
        default: fields.default === undefined ? "" : String(fields.default),
      };
    },
  );
}

export function getMods(root: string = repoRoot): Mod[] {
  const marketplace = readJson(
    join(root, ".claude-plugin", "marketplace.json"),
  );
  const manifest = readJson(join(root, ".release-please-manifest.json"));
  const version = required(text(manifest.mods), "mods version", "manifest");
  const license = required(
    text(readJson(join(root, "mods", "package.json")).license),
    "license",
    "mods/package.json",
  );
  const readme = readFileSync(join(root, "mods", "README.md"), "utf8");
  const table = readTable(readme);
  const entries = Array.isArray(marketplace.plugins) ? marketplace.plugins : [];

  return entries
    .map((entry) => (entry ?? {}) as Record<string, unknown>)
    .filter((entry) => text(entry.source).startsWith("./mods/"))
    .map((entry) => {
      const name = required(text(entry.name), "name", "marketplace entry");
      const plugin = readJson(
        join(root, "mods", name, ".claude-plugin", "plugin.json"),
      );
      const { details, example } = readSection(readme, name);
      const row = table.get(name);
      if (row === undefined) {
        throw new Error(`${name}: no row in the mods/README.md table`);
      }
      const worksIn = toWorksIn(row.worksIn, name);
      return {
        name,
        title: text(plugin.displayName) || name,
        summary: required(text(entry.description), "description", name),
        about: required(text(plugin.description), "description", name),
        worksIn,
        places: placesFor[worksIn],
        shows: row.shows,
        details,
        example,
        settings: readSettings(plugin.userConfig),
        version,
        license,
        notesUrl: `${readmeUrl}${row.anchor}`,
      };
    });
}

// The /mods lead, on the page and in /mods.md.
export const modsLead =
  "Skills teach Claude how to do a job. Mods change Claude Code itself: a line above the prompt, a toast when something finishes, a guard on a risky command. Install only the ones you want.";

// Where mods run, said once for the page and its Markdown.
export const modsScope =
  "Mods run in Claude Code only: each says whether it works in the terminal, the desktop app or both. They don't work in the Claude app, Codex, Cursor, OpenCode or Antigravity.";

// The commands that install one mod in Claude Code.
export function modInstallCommands(name: string): string[] {
  return [
    "claude plugin marketplace add tartinerlabs/skills",
    `claude plugin install ${name}@tartinerlabs`,
  ];
}

// The published illustrations of one kind (mods, skills or plugins), from
// that kind's manifest in the public Blob store. The pages stay prerendered:
// the read is cached, and a publish revalidates the kind's tag (see
// /api/revalidate/[kind]), so a new picture shows without a redeploy. The read
// is a plain request for a public file and needs no Blob credentials. Without
// a store or a manifest nothing shows an image: a missing or broken one must
// never fail a build or `next dev`.
export async function getImages(
  kind: IllustrationKind,
): Promise<Record<string, ModImageView>> {
  "use cache";
  cacheLife("max");
  cacheTag(illustrationTags[kind]);

  const host = modImagesHost(process.env.BLOB_STORE_ID);
  if (!host) {
    return {};
  }
  const source = `https://${host}/${manifestPathnameFor(kind)}`;
  try {
    const response = await fetch(source, { signal: AbortSignal.timeout(5000) });
    // Nothing is published yet.
    if (response.status === 404) {
      return {};
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return modImageViews(await response.json(), host, kind);
  } catch (error) {
    console.warn(`Images: no manifest read from ${source} (${error}).`);
    return {};
  }
}
