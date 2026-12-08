import assert from "node:assert/strict";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import { skillSummary } from "./api";
import { apiCatalog, apiCatalogType, openApiDocument } from "./openapi";
import { getSkills } from "./skills";

const siteUrl = new URL("https://skills.example.com");

test("the summary has every field the OpenAPI schema requires", () => {
  const doc = openApiDocument(siteUrl);
  const required = doc.components.schemas.SkillSummary.required;
  for (const skill of getSkills()) {
    assert.deepEqual(
      Object.keys(skillSummary(skill, siteUrl)).sort(),
      [...required].sort(),
      skill.name,
    );
  }
});

test("the OpenAPI document gives each operation an id and a description", () => {
  const doc = openApiDocument(siteUrl);
  assert.equal(doc.openapi, "3.1.1");
  assert.deepEqual(doc.servers, [{ url: "https://skills.example.com" }]);
  const ids = new Set<string>();
  for (const [path, item] of Object.entries(doc.paths)) {
    for (const operation of Object.values(item)) {
      assert.ok(operation.operationId, path);
      assert.ok(!ids.has(operation.operationId), operation.operationId);
      ids.add(operation.operationId);
      assert.ok(operation.description.length > 0, path);
      assert.ok(operation.responses["200"].content, path);
    }
  }
  assert.deepEqual([...ids].sort(), ["getMetrics", "getSkill", "listSkills"]);
  const [name] = doc.paths["/api/skills/{name}"].get.parameters;
  assert.deepEqual(
    name?.schema.enum,
    collections.flatMap((c) => c.skills.map((s) => s.name)),
  );
});

test("every $ref in the OpenAPI document resolves", () => {
  const doc = openApiDocument(siteUrl);
  const refs = JSON.stringify(doc).match(/"\$ref":"[^"]+"/g) ?? [];
  assert.ok(refs.length > 0);
  for (const ref of refs) {
    const name = ref.slice('"$ref":"#/components/schemas/'.length, -1);
    assert.ok(name in doc.components.schemas, ref);
  }
});

test("the API catalog is an RFC 9727 linkset to the OpenAPI document", () => {
  assert.ok(apiCatalogType.startsWith("application/linkset+json"));
  assert.ok(apiCatalogType.includes("rfc9727"));
  const [entry] = apiCatalog(siteUrl).linkset;
  assert.equal(entry?.anchor, "https://skills.example.com/");
  assert.deepEqual(entry?.["service-desc"], [
    {
      href: "https://skills.example.com/openapi.json",
      type: "application/vnd.oai.openapi+json",
    },
  ]);
});
