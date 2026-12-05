import { defineAgent } from "eve";

// Checks one draft at a time. The illustrator cannot call it: only the
// illustrate-mod tool does, so a draft is always reviewed before it is
// published.
export default defineAgent({
  description:
    "Check one mod illustration draft against the house rules and say what to fix.",
  model: "anthropic/claude-sonnet-5.5",
  tool: false,
});
