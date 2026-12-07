// GitHub Actions referenced by a skill must be pinned to a full commit SHA.

import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
  collectFiles,
  errorMessage,
  type SkillRef,
  toSlash,
} from "./shared.ts";

const actionPinningRule =
  "plugins/workflow/skills/github-actions/rules/action-pinning.md";

const actionUseRE =
  /\buses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)@([^\s`]+)/g;
const fullCommitShaRE = /^[a-f0-9]{40}$/i;
const refCommentRE = /^\s+#\s+\S/;

function checkActionUses(
  root: string,
  file: string,
  source: string,
  errors: string[],
): void {
  const relPath = toSlash(relative(root, file));
  let allowMutableExample = false;

  for (const [index, line] of source.split("\n").entries()) {
    if (relPath === actionPinningRule && line.startsWith("### ")) {
      allowMutableExample = line === "### Incorrect";
    }

    for (const match of line.matchAll(actionUseRE)) {
      const action = match[1];
      const ref = match[2];
      if (allowMutableExample || ref === "<full-SHA>") {
        continue;
      }

      const location = `${relPath}:${index + 1}`;
      if (!fullCommitShaRE.test(ref)) {
        errors.push(
          `${location}: \`${action}@${ref}\` must use a full 40-character commit SHA`,
        );
        continue;
      }

      const remainder = line.slice(match.index + match[0].length);
      if (!refCommentRE.test(remainder)) {
        errors.push(
          `${location}: \`${action}@${ref}\` must include a version or source-ref comment`,
        );
      }
    }
  }
}

export function validateActionPinning(
  root: string,
  skills: SkillRef[],
  errors: string[],
): void {
  const files: string[] = [];
  for (const skill of skills) {
    files.push(...collectFiles(join(root, skill.dir), [".md"]));
  }
  files.push(
    ...collectFiles(join(root, ".github/workflows"), [".yml", ".yaml"]),
  );

  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, "utf8");
    } catch (error) {
      errors.push(`${file}: ${errorMessage(error)}`);
      continue;
    }
    checkActionUses(root, file, source, errors);
  }
}
