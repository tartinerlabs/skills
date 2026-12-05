// The subjects of the skill and plugin illustrations, read from the repository
// at a pushed commit. The drawing pipeline runs on the previous deployment,
// so it cannot trust its own bundled files: it learns from the push which
// subject files changed and reads them from raw GitHub at that commit. The
// workflow steps import this file, so it stays free of Next.js and server-only
// imports.

import { parse as parseYaml } from "yaml";
import type { IllustrationKind } from "./mod-images";

export type SubjectKind = Extract<IllustrationKind, "skills" | "plugins">;

export type SubjectFile = { kind: SubjectKind; slug: string; path: string };

export type ReadSubject = {
  kind: SubjectKind;
  slug: string;
  subject: string | null;
};

const slugPattern = /^[a-z0-9-]+$/;

// Xcode Skills are Apple's own export and carry no subjects of ours.
const excludedCollections = new Set(["xcode-skills"]);

// Whether a repo path holds a subject: a skill's SKILL.md or a collection's
// README. Skills are known by their path, not the catalog, since a new skill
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
  if (parts.length === 3 && parts[2] === "README.md") {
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

// The subject files a GitHub push leaves behind, once per skill or plugin.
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
      const file = subjectFileFor(path);
      if (file) {
        files.set(`${file.kind}:${file.slug}`, { ...file, path });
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

// A plugin's subject: the first `<!-- illustration: … -->` comment between
// its README's H1 and the next heading.
export function readPluginSubject(readme: string): string | null {
  const lines = readme.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.startsWith("# "));
  if (start < 0) {
    return null;
  }
  const end = lines.findIndex(
    (line, index) => index > start && /^#{1,6} /.test(line),
  );
  const body = lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
  const subject = /<!--\s*illustration:\s*([\s\S]*?)\s*-->/.exec(body)?.[1];
  return subject ? collapse(subject) : null;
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
  if (!subjectFileFor(path)) {
    throw new Error(`Not a subject file: ${path}`);
  }
  return `https://raw.githubusercontent.com/tartinerlabs/skills/${ref}/${path}`;
}

// One subject at a ref. A missing file has no subject; any other failure
// throws, so the workflow step retries.
export async function fetchSubject(
  ref: string,
  { kind, slug, path }: SubjectFile,
  fetcher: typeof fetch = fetch,
): Promise<ReadSubject> {
  const response = await fetcher(rawGitHubUrl(ref, path), {
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) {
    return { kind, slug, subject: null };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${path} at ${ref}`);
  }
  const text = await response.text();
  const subject =
    kind === "skills" ? readSkillSubject(text) : readPluginSubject(text);
  return { kind, slug, subject };
}
