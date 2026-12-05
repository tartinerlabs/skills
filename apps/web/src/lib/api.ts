import { collections } from "@repo/catalog";
import { channelIds } from "./channels";
import type { Skill } from "./skills";

// The site's read-only JSON API, for agents and scripts: the skill list at
// /api/skills, one skill at /api/skills/<name>, and the install counts at
// /api/metrics. /openapi.json describes it (OpenAPI 3.1) and
// /.well-known/api-catalog points to that (RFC 9727). Errors are RFC 9457
// problem details, never an HTML page.

const skillNames = collections.flatMap((collection) =>
  collection.skills.map((skill) => skill.name),
);

function href(path: string, siteUrl: URL): string {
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

const problems = {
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

export const openApiMediaType = "application/vnd.oai.openapi+json";

const problemResponse = (description: string) => ({
  description,
  content: {
    "application/problem+json": {
      schema: { $ref: "#/components/schemas/Problem" },
    },
  },
});

const skillSummaryProperties = {
  name: { type: "string", description: "The skill's identifier." },
  collection: {
    type: "string",
    enum: collections.map((collection) => collection.name),
    description: "The collection plugin the skill ships in.",
  },
  command: {
    type: "string",
    description: "How to run it in Claude Code, as `/<collection>:<skill>`.",
  },
  title: { type: "string", description: "A plain-language name." },
  description: {
    type: "string",
    description: "What the skill does and when an agent should load it.",
  },
  shortDescription: { type: "string", description: "One line on the skill." },
  goal: { type: "string", description: "The job the skill helps with." },
  audience: {
    type: "array",
    items: { type: "string" },
    description: "Who the skill is for.",
  },
  license: { type: "string", description: "SPDX licence identifier." },
  version: { type: "string", description: "The current release." },
  added: {
    type: "string",
    format: "date",
    description: "The day the skill first shipped.",
  },
  url: { type: "string", format: "uri", description: "The skill's page." },
  markdownUrl: {
    type: "string",
    format: "uri",
    description: "The page in Markdown, with install steps for each agent.",
  },
  apiUrl: {
    type: "string",
    format: "uri",
    description: "This skill's JSON at /api/skills/{name}.",
  },
};

export function openApiDocument(siteUrl: URL) {
  return {
    openapi: "3.1.1",
    info: {
      title: "Tartiner Labs skills API",
      version: "1.0.0",
      summary: "Read-only JSON for the agent skills listed on this site.",
      description:
        "Lists the free agent skills from https://github.com/tartinerlabs/skills: what each does, which collection installs it and where its Markdown install guide is. Every endpoint is a public GET that needs no key. Errors are RFC 9457 problem details with a stable `code` and a `resolution` hint. There is no rate limit of its own beyond the hosting platform's.",
      license: { name: "MIT", identifier: "MIT" },
      contact: {
        name: "Tartiner Labs",
        url: href("/contact", siteUrl),
      },
    },
    externalDocs: {
      description: "The skills in Markdown, for agents (llms.txt)",
      url: href("/llms.txt", siteUrl),
    },
    servers: [{ url: siteUrl.origin }],
    tags: [
      { name: "skills", description: "The skills this site lists." },
      { name: "metrics", description: "Install counts and repository stats." },
    ],
    paths: {
      "/api/skills": {
        get: {
          operationId: "listSkills",
          summary: "List every skill",
          description:
            "Every skill the site lists, in catalog order. Pick one by its `description`, then read `markdownUrl` for its install steps.",
          tags: ["skills"],
          responses: {
            "200": {
              description: "The skills.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SkillList" },
                },
              },
            },
          },
        },
      },
      "/api/skills/{name}": {
        get: {
          operationId: "getSkill",
          summary: "Get one skill",
          description:
            "One skill with its rules (the checks it applies) and a link to its source.",
          tags: ["skills"],
          parameters: [
            {
              name: "name",
              in: "path",
              required: true,
              description: "The skill's `name`, as /api/skills lists it.",
              schema: { type: "string", enum: skillNames },
            },
          ],
          responses: {
            "200": {
              description: "The skill.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Skill" },
                },
              },
            },
            "404": problemResponse(
              "No skill has that name (`code`: `skill_not_found`).",
            ),
          },
        },
      },
      "/api/metrics": {
        get: {
          operationId: "getMetrics",
          summary: "Get install counts, copy counts and repository stats",
          description:
            "Install counts per skill from skills.sh, copies of the install steps per skill and agent from this site's analytics, and the repository's stars and latest release from GitHub. Each is cached for up to 30 days and refreshed with every deployment; the latest release refreshes as soon as one is published. A source that fails gives an empty object or null rather than an error, until the next deployment.",
          tags: ["metrics"],
          responses: {
            "200": {
              description: "The counts.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Metrics" },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        SkillSummary: {
          type: "object",
          required: Object.keys(skillSummaryProperties),
          properties: skillSummaryProperties,
        },
        SkillList: {
          type: "object",
          required: ["count", "skills"],
          properties: {
            count: { type: "integer", minimum: 0 },
            skills: {
              type: "array",
              items: { $ref: "#/components/schemas/SkillSummary" },
            },
          },
        },
        Rule: {
          type: "object",
          required: ["name", "title", "summary", "impact"],
          properties: {
            name: { type: "string" },
            title: { type: "string" },
            summary: { type: ["string", "null"] },
            impact: { type: ["string", "null"] },
          },
        },
        Skill: {
          allOf: [
            { $ref: "#/components/schemas/SkillSummary" },
            {
              type: "object",
              required: [
                "about",
                "whenToUse",
                "source",
                "sourceUrl",
                "rules",
                "referenceCount",
              ],
              properties: {
                about: { type: "string" },
                whenToUse: { type: ["string", "null"] },
                source: {
                  type: "string",
                  description: "The GitHub repository, as owner/name.",
                },
                sourceUrl: { type: "string", format: "uri" },
                rules: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Rule" },
                },
                referenceCount: { type: "integer", minimum: 0 },
              },
            },
          ],
        },
        Metrics: {
          type: "object",
          required: ["installs", "copies", "weekly", "repo"],
          properties: {
            installs: {
              type: "object",
              additionalProperties: { type: "integer", minimum: 0 },
              description: "Installs per skill name.",
            },
            copies: {
              type: "object",
              additionalProperties: {
                type: "object",
                propertyNames: { enum: [...channelIds] },
                additionalProperties: { type: "integer", minimum: 0 },
              },
              description:
                "Copies of the install steps per skill name, then per agent.",
            },
            weekly: {
              type: "array",
              description:
                "Copies of any install steps in each of the last twelve full weeks, oldest first.",
              items: {
                type: "object",
                required: ["week", "copies"],
                properties: {
                  week: {
                    type: "string",
                    format: "date",
                    description: "The day the week starts.",
                  },
                  copies: { type: "integer", minimum: 0 },
                },
              },
            },
            repo: {
              oneOf: [
                { type: "null" },
                {
                  type: "object",
                  required: ["stars", "release"],
                  properties: {
                    stars: { type: ["integer", "null"] },
                    release: { type: ["string", "null"] },
                  },
                },
              ],
            },
          },
        },
        Problem: {
          type: "object",
          description: "RFC 9457 problem details.",
          required: ["type", "title", "status", "detail", "code", "resolution"],
          properties: {
            type: { type: "string", format: "uri" },
            title: { type: "string" },
            status: { type: "integer" },
            detail: { type: "string" },
            instance: { type: "string" },
            code: {
              type: "string",
              enum: Object.keys(problems),
              description: "Stable error code to act on.",
            },
            resolution: {
              type: "string",
              description: "What to do about the error.",
            },
          },
        },
      },
    },
  };
}

// RFC 9727 asks for this profile on the catalog's media type.
export const apiCatalogType =
  'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';

// The API catalog (RFC 9727) as an RFC 9264 linkset: the API's base, its
// OpenAPI description and the docs written for agents. The base is the site's
// origin, as in the OpenAPI `servers`: /api itself answers with a 404 problem.
export function apiCatalog(siteUrl: URL) {
  return {
    linkset: [
      {
        anchor: href("/", siteUrl),
        "service-desc": [
          { href: href("/openapi.json", siteUrl), type: openApiMediaType },
        ],
        "service-doc": [
          { href: href("/llms.txt", siteUrl), type: "text/markdown" },
        ],
      },
    ],
  };
}
