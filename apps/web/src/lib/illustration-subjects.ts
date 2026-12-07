// The subjects of the illustrations, read from the repository at a pushed
// commit. The drawing pipeline runs on the previous deployment,
// so it cannot trust its own bundled files: it learns from the push which
// subject files changed and reads them from raw GitHub at that commit. The
// workflow steps import this file, so it stays free of Next.js and server-only
// imports.

import { parse as parseYaml } from "yaml";
import { type IllustrationKind, readIllustrationSubject } from "./mod-images";

export type SubjectKind = Extract<IllustrationKind, "skills" | "plugins">;

export type SubjectFile = { kind: SubjectKind; slug: string; path: string };

// One thing to draw: its kind, its slug and the repo file holding its
// subject. Every mod's subject is in the mods' README.
export type IllustrationItem = {
  kind: IllustrationKind;
  slug: string;
  path: string;
};

export type ReadSubject = {
  kind: IllustrationKind;
  slug: string;
  subject: string | null;
};

export const modsReadmePath = "mods/README.md";

const slugPattern = /^[a-z0-9-]+$/;

// Xcode Skills are Apple's own export and carry no subjects of ours.
const excludedCollections = new Set(["xcode-skills"]);

// Whether a repo path holds a subject: a skill's SKILL.md or a collection's
// .claude-plugin/plugin.json. Skills are known by their path, not the catalog, since a new skill
// is not in the deployed catalog yet.
export function subjectFileFor(
  path: string,
): { kind: SubjectKind; slug: string } | null {
  const parts = path.split("/");
  const collection = parts[1];
  if (
    parts[0] !== "plugins" ||
    !collection ||
    excludedCollections.has(collection) ||
    !slugPattern.test(collection)
  ) {
    return null;
  }
  if (
    parts.length === 4 &&
    parts[2] === ".claude-plugin" &&
    parts[3] === "plugin.json"
  ) {
    return { kind: "plugins", slug: collection };
  }
  if (
    parts.length === 5 &&
    parts[2] === "skills" &&
    slugPattern.test(parts[3]) &&
    parts[4] === "SKILL.md"
  ) {
    return { kind: "skills", slug: parts[3] };
  }
  return null;
}

function stringsIn(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

// The skill's SKILL.md for any file in that skill's folder, such as one of
// its rules/ or references/, so a change anywhere in a skill counts as a
// change to the skill. subjectFileFor still checks the result, so the path
// returned is only ever a SKILL.md.
function skillFileOf(path: string): SubjectFile | null {
  const parts = path.split("/");
  if (parts.length < 5 || parts[0] !== "plugins" || parts[2] !== "skills") {
    return null;
  }
  const skillMd = [...parts.slice(0, 4), "SKILL.md"].join("/");
  const file = subjectFileFor(skillMd);
  return file && { ...file, path: skillMd };
}

// The subject files a GitHub push leaves behind, once per skill or plugin.
// A skill counts when any file in its folder is added or modified; only
// removing its SKILL.md drops it. Whether it is drawn is still decided by
// its subject, so a skill whose picture is current draws nothing.
// The commits are replayed in order so only each file's final state counts:
// a file a later commit removes is dropped, as there is nothing to draw, and
// a skill moved to a new path keeps only that path. The push webhook lists
// the files of each commit in `commits[]` (capped at 2048 commits) and of the
// last one in `head_commit`, so `head_commit` is replayed last too. Replaying
// it twice when it is already in `commits` changes nothing.
export function subjectFilesInPush(payload: unknown): SubjectFile[] {
  if (payload === null || typeof payload !== "object") {
    return [];
  }
  const { commits, head_commit } = payload as Record<string, unknown>;
  const entries = [
    ...(Array.isArray(commits) ? commits : []),
    head_commit,
  ].filter(
    (commit): commit is Record<string, unknown> =>
      commit !== null && typeof commit === "object",
  );
  const files = new Map<string, SubjectFile>();
  for (const commit of entries) {
    for (const path of stringsIn(commit.removed)) {
      const file = subjectFileFor(path);
      const key = file && `${file.kind}:${file.slug}`;
      // Only forget the slug if this is the path it is known by, so a move
      // within one commit does not drop the new path.
      if (key && files.get(key)?.path === path) {
        files.delete(key);
      }
    }
    for (const path of [
      ...stringsIn(commit.added),
      ...stringsIn(commit.modified),
    ]) {
      const subject = subjectFileFor(path);
      const file = subject ? { ...subject, path } : skillFileOf(path);
      if (file) {
        files.set(`${file.kind}:${file.slug}`, file);
      }
    }
  }
  return [...files.values()];
}

function collapse(text: string): string | null {
  const subject = text.replace(/\s+/g, " ").trim();
  return subject.length > 0 ? subject : null;
}

// A skill's subject: `metadata.illustration` in its SKILL.md frontmatter.
// Anything malformed gives no subject rather than an error.
export function readSkillSubject(skillMd: string): string | null {
  const frontmatter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(
    skillMd.replace(/\r\n/g, "\n"),
  )?.[1];
  if (frontmatter === undefined) {
    return null;
  }
  let fields: unknown;
  try {
    fields = parseYaml(frontmatter);
  } catch {
    return null;
  }
  if (fields === null || typeof fields !== "object") {
    return null;
  }
  const metadata = (fields as Record<string, unknown>).metadata;
  if (metadata === null || typeof metadata !== "object") {
    return null;
  }
  const subject = (metadata as Record<string, unknown>).illustration;
  return typeof subject === "string" ? collapse(subject) : null;
}

// A plugin's subject: `metadata.illustration` in its
// .claude-plugin/plugin.json. Anything malformed gives no subject rather
// than an error.
export function readPluginSubject(manifest: string): string | null {
  let fields: unknown;
  try {
    fields = JSON.parse(manifest);
  } catch {
    return null;
  }
  if (fields === null || typeof fields !== "object") {
    return null;
  }
  const metadata = (fields as Record<string, unknown>).metadata;
  if (metadata === null || typeof metadata !== "object") {
    return null;
  }
  const subject = (metadata as Record<string, unknown>).illustration;
  return typeof subject === "string" ? collapse(subject) : null;
}

// The subject an item has in the text of its subject file.
export function subjectIn(item: IllustrationItem, text: string): string | null {
  if (item.kind === "mods") {
    return readIllustrationSubject(text, item.slug);
  }
  return item.kind === "skills"
    ? readSkillSubject(text)
    : readPluginSubject(text);
}

// Whether an item's path is the file that holds its subject, so a step given
// an item cannot be pointed at any other file in the repository.
export function isItemPath(item: IllustrationItem): boolean {
  if (item.kind === "mods") {
    return item.path === modsReadmePath && slugPattern.test(item.slug);
  }
  const file = subjectFileFor(item.path);
  return file !== null && file.kind === item.kind && file.slug === item.slug;
}

// A subject file on main through the GitHub REST API (src/lib/github.ts), for
// checking a subject is still the current one. raw.githubusercontent.com can
// serve a branch from a cache minutes old, so a check against it right after
// a push would see the subject from before the push.
export function contentsPathOnMain(path: string): string {
  if (path !== modsReadmePath && !subjectFileFor(path)) {
    throw new Error(`Not a subject file: ${path}`);
  }
  return `/contents/${path}?ref=main`;
}

// A full commit SHA, or a branch name of plain segments (no `..`, no
// leading dot or slash), so the ref cannot reach outside the repository.
function isRef(ref: string): boolean {
  return (
    /^[0-9a-f]{40}$/.test(ref) ||
    /^[A-Za-z0-9_-][\w-]*(?:[./][\w-]+)*$/.test(ref)
  );
}

export function rawGitHubUrl(ref: string, path: string): string {
  if (!isRef(ref)) {
    throw new Error(`Not a commit SHA or branch name: ${ref}`);
  }
  if (path !== modsReadmePath && !subjectFileFor(path)) {
    throw new Error(`Not a subject file: ${path}`);
  }
  return `https://raw.githubusercontent.com/tartinerlabs/skills/${ref}/${path}`;
}

// One subject at a ref. A missing file has no subject; any other failure
// throws, so the workflow step retries.
export async function fetchSubject(
  ref: string,
  item: IllustrationItem,
  fetcher: typeof fetch = fetch,
): Promise<ReadSubject> {
  const { kind, slug, path } = item;
  const response = await fetcher(rawGitHubUrl(ref, path), {
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) {
    return { kind, slug, subject: null };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${path} at ${ref}`);
  }
  return { kind, slug, subject: subjectIn(item, await response.text()) };
}
