import { RuleConfigSeverity, type UserConfig } from "@commitlint/types";

// Conventional commits (the preset's types) with no scope and a header of at
// most 50 characters.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [RuleConfigSeverity.Error, "always", 50],
    "scope-empty": [RuleConfigSeverity.Error, "always"],
  },
} satisfies UserConfig;
