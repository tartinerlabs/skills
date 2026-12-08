import { collections } from "@repo/catalog";
import type { Skill } from "./skills";

// The site's read-only JSON API, for agents and scripts: the skill list at
// /api/skills, one skill at /api/skills/<name>, and the install counts at
// /api/metrics. /openapi.json describes it (OpenAPI 3.1) and
// /.well-known/api-catalog points to that (RFC 9727). Errors are RFC 9457
// problem details, never an HTML page.

export const skillNames = collections.flatMap((collection) =>
  collection.skills.map((skill) => skill.name),
);

export function href(path: string, siteUrl: URL): string {
  return new URL(path, siteUrl).href;
}

export type SkillSummary = {
  name: string;
  collection: string;
  command: string;
  title: string;
  description: string;
  shortDescription: string;
  goal: string;
  audience: string[];
  license: string;
  version: string;
  added: string;
  url: string;
  markdownUrl: string;
  apiUrl: string;
};

export type SkillDetail = SkillSummary & {
  about: string;
  whenToUse: string | null;
  source: string;
  sourceUrl: string;
  rules: Skill["rules"];
  referenceCount: number;
};

export function skillSummary(skill: Skill, siteUrl: URL): SkillSummary {
  return {
    name: skill.name,
    collection: skill.collection,
    command: skill.command,
    title: skill.title,
    description: skill.description,
    shortDescription: skill.shortDescription,
    goal: skill.goal,
    audience: skill.audience,
    license: skill.license,
    version: skill.version,
    added: skill.added,
    url: href(`/skills/${skill.name}`, siteUrl),
    markdownUrl: href(`/skills/${skill.name}.md`, siteUrl),
    apiUrl: href(`/api/skills/${skill.name}`, siteUrl),
  };
}

export function skillDetail(skill: Skill, siteUrl: URL): SkillDetail {
  return {
    ...skillSummary(skill, siteUrl),
    about: skill.about,
    whenToUse: skill.whenToUse,
    source: skill.source,
    sourceUrl: `https://github.com/${skill.source}/tree/main/plugins/${skill.collection}/skills/${skill.name}`,
    rules: skill.rules,
    referenceCount: skill.referenceCount,
  };
}

export function isSkillName(name: string): boolean {
  return skillNames.includes(name);
}

export type Problem = {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  code: string;
  resolution: string;
};

export const problems = {
  skill_not_found: {
    status: 404,
    title: "Skill not found",
    resolution:
      "List the skills at /api/skills and use a `name` from that list.",
  },
  endpoint_not_found: {
    status: 404,
    title: "Endpoint not found",
    resolution:
      "See /openapi.json for the endpoints this API offers; every one is a GET.",
  },
} as const;

export type ProblemCode = keyof typeof problems;

// An RFC 9457 problem: `type` points to where the code is documented,
// `code` and `resolution` are extension members an agent can act on.
export function problem(
  code: ProblemCode,
  detail: string,
  siteUrl: URL,
  instance?: string,
): Response {
  const { status, title, resolution } = problems[code];
  const body: Problem = {
    type: href(`/openapi.json#problem-${code}`, siteUrl),
    title,
    status,
    detail,
    ...(instance === undefined ? {} : { instance }),
    code,
    resolution,
  };
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    status,
    headers: { "Content-Type": "application/problem+json; charset=utf-8" },
  });
}

export function json(body: unknown, headers: HeadersInit = {}): Response {
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
