// validate-skills checks the repository's skills, collection plugins and
// mods, and that every copy of a fact matches its owner. Each check lives in
// its own module; this file runs them in order.
//
// Run from the repo root: pnpm validate

import { type Collection, collections } from "@repo/catalog";
import { validateActionPinning } from "./action-pinning.ts";
import { validateDuplicateBlocks } from "./duplicate-blocks.ts";
import { validateMods } from "./mods.ts";
import {
  validateCollections,
  validateContainment,
  validatePlugins,
} from "./plugins.ts";
import { validateSkill } from "./skills.ts";
import { validateSyncedCopies } from "./synced-copies.ts";

export function validate(root: string, colls: Collection[]): string[] {
  const errors: string[] = [];

  const skills = validateCollections(root, colls, errors);
  for (const skill of skills) {
    validateSkill(root, skill, errors);
  }

  validateDuplicateBlocks(root, skills, errors);
  validatePlugins(root, colls, errors);
  validateSyncedCopies(root, colls, errors);
  validateMods(root, errors);
  validateContainment(root, colls, errors);
  validateActionPinning(root, skills, errors);

  return errors;
}

function main(): void {
  const root = process.argv[2] ?? ".";
  const errors = validate(root, collections);
  if (errors.length > 0) {
    console.error(
      `✖ Skill validation failed with ${errors.length} error(s):\n`,
    );
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }
  console.log("✓ Skill validation passed");
}

if (import.meta.main) {
  main();
}
