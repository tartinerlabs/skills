// Prose blocks repeated across skills.

import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
  byteLength,
  collectFiles,
  countOccurrences,
  type SkillRef,
} from "./shared.ts";
import { frontmatterEnd } from "./skills.ts";

// Thresholds for the cross-skill duplicate-block check. Below these a repeated
// block is a shared command or a table row, not a duplicated instruction.
//
// dupMinLines is what keeps the check honest. The target is copy-pasted policy
// and report templates — multi-line blocks. Two skills stating the same
// one-line fact ("detect the package manager from the lockfile") are sharing
// vocabulary, not duplicating an instruction, and they cannot factor it out
// anyway: each skill ships on its own.
const dupMinChars = 80;
const dupMinTokens = 12;
const dupMinLines = 3;

function tokens(block: string): string[] {
  return block.split(/\s+/).filter((token) => token !== "");
}

// normaliseBlock collapses whitespace runs so that reflowed copies of the same
// paragraph still compare equal. Case is kept: exact-after-normalisation is
// predictable, where fuzzy matching produces false positives faster than it
// finds real duplication.
function normaliseBlock(block: string): string {
  return tokens(block).join(" ");
}

// stripFences blanks out fenced code blocks, keeping line numbering intact.
//
// Prose is the target. Two skills legitimately quote the same command — the
// `pip-audit` invocation belongs in both the security audit and the Python
// dependency guide — and neither is a duplicated instruction.
function stripFences(source: string): string {
  const lines = source.split("\n");
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      lines[index] = "";
      continue;
    }
    if (inFence) {
      lines[index] = "";
    }
  }
  return lines.join("\n");
}

// Report prose blocks repeated verbatim across two different skills. Each skill
// ships independently (per collection, and individually via skills.sh), so
// shared text cannot be factored out — it has to be written once, in the skill
// that owns the rule.
//
// Only cross-skill repeats are errors. Within a single skill, repetition is
// often legitimate: the per-language references/ guides restate a caveat with
// local context on purpose.
//
// Two limitations to accept rather than engineer around. Only byte-identical
// blocks are caught, so a reworded near-duplicate (six report templates with
// different row labels) still needs a human eye. And fenced code is excluded,
// so a shared command is never reported. Both bounds keep the check quiet
// enough to be trusted; widening either produces false positives faster than
// true ones.
export function validateDuplicateBlocks(
  root: string,
  skills: SkillRef[],
  errors: string[],
): void {
  const seen = new Map<string, { skill: string; where: string }>();

  for (const skill of skills) {
    const files = collectFiles(join(root, skill.dir), [".md"]).sort();
    for (const file of files) {
      let source: string;
      try {
        source = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      // Blank the frontmatter rather than cutting it, so reported line
      // numbers stay anchored to the real file. stripFences below does
      // the same for fenced code.
      const end = frontmatterEnd(source);
      if (end >= 0) {
        const cut = end + "\n---\n".length;
        source =
          "\n".repeat(countOccurrences(source.slice(0, cut), "\n")) +
          source.slice(cut);
      }

      source = stripFences(source);

      const relPath = relative(root, file);

      let lineNumber = 1;
      for (const block of source.split("\n\n")) {
        const startLine = lineNumber;
        lineNumber += countOccurrences(block, "\n") + 2;

        const normalised = normaliseBlock(block);
        if (
          byteLength(normalised) < dupMinChars ||
          tokens(normalised).length < dupMinTokens
        ) {
          continue;
        }
        if (block.trim().split("\n").length < dupMinLines) {
          continue;
        }

        const where = `${relPath}:${startLine}`;
        const first = seen.get(normalised);
        if (first === undefined) {
          seen.set(normalised, { skill: skill.name, where });
          continue;
        }
        if (first.skill === skill.name) {
          continue;
        }
        const excerpt = Array.from(normalised).slice(0, 60).join("");
        errors.push(
          `${where}: block duplicated from ${first.where} (${JSON.stringify(excerpt)}…) — keep one copy where the rule is defined`,
        );
      }
    }
  }
}
