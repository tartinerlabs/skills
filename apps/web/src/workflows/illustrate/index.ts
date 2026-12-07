import { createHook, FatalError, sleep } from "workflow";
import type { IllustrationKind } from "../../lib/mod-images";
import {
  closeLogs,
  drawDraft,
  manifestIsLive,
  refreshSite,
  reviewDraft,
  writeManifest,
} from "./steps";

// This file runs in the workflow sandbox, which has no Node core modules, so
// it imports only "workflow", the steps, and types. Anything needing Node,
// such as src/lib/mod-images, is loaded inside the steps.

export type IllustrateResult =
  | {
      slug: string;
      published: true;
      url: string;
      alt: string;
      drafts: number;
      refresh: "started" | "needed";
    }
  | { slug: string; published: false; drafts: number; failed: string[] };

// The start token of an item's run. /api/revalidate starts the run with it,
// and the run disposes the start Hook through it; a different string would
// open an unrelated Hook and keep the token held, so both build it here.
export function illustrateToken(kind: string, slug: string): string {
  return `illustrate:${kind}:${slug}`;
}

// Draws, reviews and publishes one mod's, skill's or plugin's illustration
// from its subject in `path` at `ref`, the commit of the push that started the
// run. /api/revalidate starts one run per item with the hook token
// `illustrate:<kind>:<slug>`, so a second push while this run holds the token
// is refused rather than drawing twice.
export async function illustrate({
  kind,
  slug,
  path,
  ref,
}: {
  kind: IllustrationKind;
  slug: string;
  path: string;
  ref: string;
}): Promise<IllustrateResult> {
  "use workflow";
  // Every way out of the run, a thrown FatalError included, closes its
  // `logs` stream.
  try {
    // One draft per run. The prompt comes from the subject alone, and
    // drawDraft reuses the upload named by the prompt's hash rather than paying
    // again, so drawing a second time would hand back the same picture. A draft
    // that fails review is redrawn by editing the subject and pushing.
    const draft = await drawDraft({ kind, slug, path }, ref);
    const verdict = await reviewDraft(draft);
    if (!verdict.passes) {
      return { slug, published: false, drafts: 1, failed: verdict.failed };
    }

    const publish = {
      kind,
      slug,
      path,
      url: draft.url,
      alt: verdict.alt,
      prompt: draft.prompt,
      subject: draft.subject,
      ref,
    };
    // writeManifest reads the manifest's etag from the CDN copy, which can be a
    // minute behind, so each write by another run refuses ours for up to a
    // minute. A push starts up to three runs (maxDrawsPerPush in
    // src/lib/mod-images, which this sandbox cannot import), so ten tries a
    // third of a minute apart outlast two other writers' minutes, with margin.
    for (let attempt = 1; !(await writeManifest(publish)); attempt++) {
      if (attempt === 10) {
        throw new FatalError(
          "The manifest kept changing, so nothing was published.",
        );
      }
      await sleep("20s");
    }
    // Nine checks over 80 seconds. When they run out the publish fails and
    // the site is not refreshed.
    for (let check = 1; !(await manifestIsLive(publish)); check++) {
      if (check === 9) {
        throw new FatalError(
          "The manifest is written, but the store still serves the old one. Redeploy the site to show the new picture.",
        );
      }
      await sleep("10s");
    }

    // The picture is live, so the token can go: a push that edits this
    // subject again during the wait below is drawn rather than refused.
    // Disposing the start hook releases its token at once.
    createHook({ token: illustrateToken(kind, slug) }).dispose();

    // The picture is already published, so a refresh that keeps failing must
    // not fail the run or skip the second refresh below; it is reported as
    // needed instead.
    let refresh: "started" | "needed";
    try {
      refresh = await refreshSite(kind);
    } catch (error) {
      console.warn(`The first refresh for "${slug}" failed:`, error);
      refresh = "needed";
    }

    // The push that started this run may also have started a production
    // deployment (apps/web/vercel.ts skips the build for some pushes).
    // Its "use cache" entries are keyed by its own build, so it prerenders the
    // kind's pages from whatever manifest it read while building, and our
    // refresh above went to the deployment that was live then. If the new one
    // read the old manifest and is promoted after that refresh, it would show
    // the old picture until something revalidates it. Ten minutes covers the
    // build and promotion, so a second refresh then reaches it. Its failure
    // does not undo the publish, so it is only logged.
    await sleep("10m");
    try {
      await refreshSite(kind);
    } catch (error) {
      console.warn(`The second refresh for "${slug}" failed:`, error);
    }

    return {
      slug,
      published: true,
      url: draft.url,
      alt: verdict.alt,
      drafts: 1,
      refresh,
    };
  } finally {
    await closeLogs();
  }
}
