import { defineEval } from "eve/evals";
import { satisfies } from "eve/evals/expect";
import { openInteractions } from "eve/events";

const published = {
  slug: "git-status",
  published: true,
  url: "https://example.public.blob.vercel-storage.com/mods/git-status-0123456789ab.webp",
  alt: "A slender young tree whose branches split and rejoin.",
  drafts: 1,
  refresh: "started",
};

// Checks that a request for one mod goes straight to the tool, once, and
// never parks on the person. The tool is stubbed, so nothing is drawn and
// nothing touches Blob or the site.
export default defineEval({
  description: "A mod is illustrated and published without waiting.",
  async test(t) {
    const session = await t.session({
      stubs: [
        {
          id: "illustrate",
          tool: "illustrate-mod",
          outcome: { response: published },
        },
      ],
    });

    const turn = await session.send("Draw the illustration for git-status.");
    turn.expectOk();
    t.check(
      openInteractions(turn.view),
      satisfies((rows: unknown[]) => rows.length === 0, "never parked"),
    );
    t.calledTool("illustrate-mod", {
      input: { slug: published.slug },
      count: 1,
    });
  },
});
