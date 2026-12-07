import assert from "node:assert/strict";
import { collections } from "@repo/catalog";
import { test } from "vitest";
import {
  audienceCounts,
  audienceText,
  type DirectoryItem,
  type Filters,
  featured,
  featuredShown,
  filterItems,
  goalCounts,
  sortItems,
  toDirectoryItem,
} from "./directory";
import { getSkills } from "./skills";

const items = getSkills().map(toDirectoryItem);

const none: Filters = { query: "", goal: null, audience: [] };

function names(list: DirectoryItem[]): string[] {
  return list.map((item) => item.name);
}

test("features every shipped skill exactly once", () => {
  const shipped = collections.flatMap((collection) =>
    collection.skills.map((skill) => skill.name),
  );
  assert.deepEqual([...featured].sort(), [...shipped].sort());
});

test("the Featured section picks one skill per goal", () => {
  const picks = featured
    .slice(0, featuredShown)
    .map((name) => items.find((item) => item.name === name)?.goal);
  assert.equal(new Set(picks).size, featuredShown);
});

test("search needs every word, ignoring small ones", () => {
  const found = names(
    filterItems(items, { ...none, query: "review my checkout" }),
  );
  assert.ok(found.includes("ux-psychology"));
  assert.deepEqual(filterItems(items, { ...none, query: "zzzz" }), []);
  assert.deepEqual(
    names(filterItems(items, { ...none, query: "/WORKFLOW:COMMIT" })),
    ["commit"],
  );
});

test("filters by goal and by any picked audience", () => {
  const design = filterItems(items, { ...none, goal: "review-a-design" });
  assert.ok(design.length > 0);
  assert.ok(design.every((item) => item.goal === "review-a-design"));

  const mixed = filterItems(items, {
    ...none,
    audience: ["designers", "founders"],
  });
  assert.ok(
    mixed.every((item) =>
      item.audience.some((a) => a === "designers" || a === "founders"),
    ),
  );
  assert.ok(
    mixed.length >
      filterItems(items, { ...none, audience: ["designers"] }).length,
  );
});

test("counts each option against the other filters", () => {
  const filters: Filters = { ...none, goal: "launch-an-app" };
  const byGoal = goalCounts(items, filters);
  assert.equal(
    Object.values(byGoal).reduce((sum, n) => sum + n, 0),
    items.length,
  );
  const byAudience = audienceCounts(items, filters);
  assert.equal(
    byAudience.founders,
    filterItems(items, { ...filters, audience: ["founders"] }).length,
  );
  assert.equal(byAudience.designers, 0);
});

test("sorts by installs, date and title, keeping featured order on ties", () => {
  const [first, second, third] = items.filter((item) =>
    ["commit", "security", "testing"].includes(item.name),
  );
  assert.ok(first && second && third);
  const counted = [
    { ...first, installs: 10, added: "2026-01-01T00:00:00+08:00" },
    { ...second, installs: 600, added: "2026-03-01T00:00:00Z" },
    { ...third, installs: null, added: null },
  ];
  assert.deepEqual(names(sortItems(counted, "installs")), [
    second.name,
    first.name,
    third.name,
  ]);
  assert.deepEqual(names(sortItems(counted, "newest")), [
    second.name,
    first.name,
    third.name,
  ]);
  assert.deepEqual(names(sortItems(items, "installs")), [...featured]);
  const titles = sortItems(items, "a-z").map((item) => item.title);
  assert.deepEqual(
    titles,
    [...titles].sort((a, b) => a.localeCompare(b, "en")),
  );
});

test("says who a skill is for in one phrase", () => {
  assert.equal(
    audienceText(["designers", "founders"]),
    "Designers, founders & indie makers",
  );
});
