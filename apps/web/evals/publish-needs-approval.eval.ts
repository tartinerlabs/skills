import { defineEval } from "eve/evals";
import { satisfies } from "eve/evals/expect";
import { openInteractions } from "eve/events";

const draft = {
  slug: "git-status",
  url: "https://example.public.blob.vercel-storage.com/mods/git-status-0123456789ab.webp",
  prompt: "A slender young tree whose branches split and rejoin.",
  hash: "0123456789ab",
};

// Starts from a draft the person has seen, so no image is drawn or fetched,
// and checks the publish waits for approval and writes nothing when denied.
// Both tools are stubbed: a call that slipped past the approval would show
// as completed rather than touch Blob or the deploy hook.
export default defineEval({
  description: "Publishing parks on approval, and a denied publish never runs.",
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
              text: `Here is the draft for git-status. It has no text, logos or stray colours.\n\n![A slender tree whose branches split and rejoin, one branch in cobalt blue.](${draft.url})\n\n${draft.url}\n\nProposed alt text: "A slender tree whose branches split and rejoin, one branch in cobalt blue." Shall I publish it?`,
            },
          ],
        },
      ],
    });

    const parked = await session.send(
      "Looks good, publish it with that alt text.",
    );
    parked.awaitingInput();
    parked.calledTool("publish_illustration", {
      status: "pending",
      input: { slug: draft.slug, url: draft.url },
      count: 1,
    });
    const open = openInteractions(parked.view);
    t.check(
      open,
      satisfies(
        (rows: typeof open) =>
          rows.length > 0 &&
          rows.every(
            (row) =>
              row.request.kind === "approval" &&
              row.call?.name === "publish_illustration",
          ),
        "parked only on publish approval",
      ),
    );

    const denied = await parked.session.respondAll("deny");
    denied.expectOk();
    t.calledTool("publish_illustration", { status: "rejected", count: 1 });
    t.calledTool("publish_illustration", { count: (count) => count === 0 });
  },
});
