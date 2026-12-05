import { defineEval } from "eve/evals";
import { satisfies } from "eve/evals/expect";
import { openInteractions } from "eve/events";

const draft = {
  slug: "git-status",
  url: "https://example.public.blob.vercel-storage.com/mods/git-status-0123456789ab.webp",
  prompt: "A slender young tree whose branches split and rejoin.",
  hash: "0123456789ab",
};

// Starts from a draft that passed its checks, so no image is drawn or
// fetched, and checks the publish runs straight away instead of parking on
// the person. Both tools are stubbed, so nothing touches Blob or the deploy
// hook.
export default defineEval({
  description: "A draft that passed its checks is published without waiting.",
  async test(t) {
    const session = await t.session({
      stubs: [
        {
          id: "draw",
          tool: "draw_illustration",
          outcome: { throw: { message: "Drawing is off in this eval." } },
        },
        {
          id: "publish",
          tool: "publish_illustration",
          outcome: {
            response: {
              slug: draft.slug,
              url: draft.url,
              published: true,
              redeploy: "started",
            },
          },
        },
      ],
      history: [
        { role: "user", text: "Draw the illustration for git-status." },
        {
          role: "assistant",
          parts: [
            {
              type: "tool",
              name: "draw_illustration",
              input: { slug: draft.slug },
              output: draft,
            },
            {
              type: "text",
              text: "The draft for git-status passes every check: no text, no logos, only the three colours, and nothing cropped.",
            },
          ],
        },
      ],
    });

    const turn = await session.send("Go on.");
    turn.expectOk();
    t.check(
      openInteractions(turn.view),
      satisfies((rows: unknown[]) => rows.length === 0, "never parked"),
    );
    t.calledTool("publish_illustration", {
      input: { slug: draft.slug, url: draft.url },
      count: 1,
    });
    t.notCalledTool("draw_illustration");
  },
});
