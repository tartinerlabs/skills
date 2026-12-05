import assert from "node:assert/strict";
import { test } from "vitest";
import {
  copiesByAgent,
  installsByPlugin,
  rankSkills,
  totalInstalls,
  weekChange,
} from "./stats";

const skills = [
  { name: "commit", title: "Make clean commits", collection: "workflow" },
  { name: "create-pr", title: "Open a pull request", collection: "workflow" },
  { name: "deps", title: "Check dependencies", collection: "security" },
  { name: "testing", title: "Write tests", collection: "tooling" },
];

const installs = { commit: 458, "create-pr": 120, testing: 30 };

test("adds up the installs", () => {
  assert.equal(totalInstalls(installs), 608);
  assert.equal(totalInstalls({}), 0);
});

test("ranks every skill by installs, ties by title", () => {
  assert.deepEqual(
    rankSkills(skills, { ...installs, deps: 30 }).map((row) => [
      row.name,
      row.count,
    ]),
    [
      ["commit", 458],
      ["create-pr", 120],
      ["deps", 30],
      ["testing", 30],
    ],
  );
  assert.equal(rankSkills(skills, {}).at(-1)?.count, 0);
});

test("sums installs per plugin", () => {
  const plugins = [
    { name: "security", title: "Security" },
    { name: "tooling", title: "Tooling" },
    { name: "workflow", title: "Workflow" },
  ];
  assert.deepEqual(installsByPlugin(plugins, skills, installs), [
    { name: "workflow", label: "Workflow", count: 578 },
    { name: "tooling", label: "Tooling", count: 30 },
    { name: "security", label: "Security", count: 0 },
  ]);
});

test("sums copies per agent across skills", () => {
  const rows = copiesByAgent({
    commit: { "claude-code": 40, codex: 12 },
    deps: { "claude-code": 5, "skills-sh": 20 },
  });
  assert.deepEqual(
    rows.slice(0, 3).map((row) => [row.label, row.count]),
    [
      ["Claude Code", 45],
      ["skills.sh", 20],
      ["Codex", 12],
    ],
  );
  assert.equal(rows.length, 7);
});

test("compares last week's copies with the week before", () => {
  const weeks = (...copies: number[]) =>
    copies.map((count, index) => ({
      week: `2026-11-${String(index + 1).padStart(2, "0")}`,
      copies: count,
    }));
  assert.equal(weekChange(weeks(58, 83, 97)), 17);
  assert.equal(weekChange(weeks(50, 46)), -8);
  assert.equal(weekChange(weeks(40, 40)), 0);
  assert.equal(weekChange(weeks(0, 12)), null);
  assert.equal(weekChange(weeks(12)), null);
  assert.equal(weekChange([]), null);
});
