import { defineAgent } from "eve";

// A model with a good eye: it checks each draft for stray text, logos,
// off-palette colours and bad cropping before offering it. The images themselves come from the image model in the draw
// tool.
export default defineAgent({
  model: "anthropic/claude-sonnet-5.5",
});
