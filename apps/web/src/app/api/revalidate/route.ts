import { get } from "@vercel/blob";
import { getToken } from "@vercel/connect";
import { createConnectWebhookVerifier } from "@vercel/connect/chat";
import { revalidateTag } from "next/cache";
import { getHookByToken, start } from "workflow/api";
import { HookConflictError } from "workflow/errors";
import { github } from "../../../lib/github";
import {
  contentsText,
  manifestPathname,
  maxDrawsPerPush,
  modsReadmeOnMainPath,
  modsReadmeUrl,
  parseModImages,
  pushTouchesModsReadme,
  staleModSlugs,
} from "../../../lib/mod-images";
import { illustrate, illustrateToken } from "../../../workflows/illustrate";

// Vercel Connect forwards GitHub events here from the `github/skills`
// connector. Connect signs each forwarded request with a Vercel OIDC token for
// this project and environment; anything else, or any request off Vercel, is
// refused. The verifier does not read the body, and any OIDC token of this
// project and environment passes it, so the push body is not trusted: a mod is
// drawn only when its subject at the pushed commit is also its subject on main.
//
// A release, or a request without an event header, clears the GitHub stats, so the latest release in
// /api/metrics updates when it ships rather than when its monthly cache runs
// out. `max` keeps serving the cached stats while the next request fetches
// fresh ones.
//
// A push to main that changes mods/README.md starts one illustrate run per
// mod whose picture is missing or drawn from another subject. Other events are
// acknowledged and ignored, so Connect does not retry them.

const verify = createConnectWebhookVerifier();

// GitHub gives a delivery 10 seconds. start() only enqueues a run, so the two
// reads are what can be slow; each gets a share of the budget.
const readTimeoutMs = 4000;

export async function POST(request: Request) {
  const body = await request.text();
  try {
    await verify(request, body);
  } catch {
    return new Response(null, { status: 401 });
  }

  const event = request.headers.get("x-github-event");
  if (event === null || event === "release") {
    revalidateTag("github", "max");
    return new Response(null, { status: 204 });
  }
  if (event !== "push") {
    return new Response(null, { status: 204 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return new Response(null, { status: 204 });
  }
  const push = pushTouchesModsReadme(payload);
  if (push === null) {
    return new Response(null, { status: 204 });
  }

  // The README at the pushed commit, which the run draws from, and on main,
  // read through the GitHub API since raw.githubusercontent.com can serve main
  // from before this push. A subject that differs between them belongs to an
  // older push delivered late or again, or to a commit that is not on main,
  // and is not drawn. No manifest yet means nothing is published; any other
  // read failure answers 502, so a Blob outage cannot make every mod look
  // stale, and Connect retries the delivery. The manifest is the public CDN
  // copy (`useCache` only applies to private blobs), up to a minute old, which
  // the hook lookups below make up for.
  let readme: string;
  let main: string;
  let manifest: ReturnType<typeof parseModImages>;
  try {
    const [atPush, onMain, current] = await Promise.all([
      fetch(modsReadmeUrl(push.sha), {
        signal: AbortSignal.timeout(readTimeoutMs),
      }).then(async (response) => {
        if (!response.ok) {
          throw new Error(`mods README: HTTP ${response.status}`);
        }
        return response.text();
      }),
      getToken("github/skills", { subject: { type: "app" } })
        .then((token) => github(modsReadmeOnMainPath, token))
        .then(contentsText),
      get(manifestPathname, {
        access: "public",
        abortSignal: AbortSignal.timeout(readTimeoutMs),
      }),
    ]);
    if (onMain === null) {
      throw new Error("mods README on main: no answer from GitHub");
    }
    readme = atPush;
    main = onMain;
    manifest = parseModImages(
      current?.statusCode === 200
        ? await new Response(current.stream).json()
        : {},
    );
  } catch (error) {
    return Response.json(
      { error: `Could not read what to draw (${error}).` },
      { status: 502 },
    );
  }

  // A mod whose start token is held already has a run drawing it, and its
  // manifest entry is only updated when that run publishes. It is left out
  // here, so it neither starts twice nor counts against the cap below.
  const candidates = staleModSlugs(readme, manifest, main);
  const held = await Promise.all(
    candidates.map(async (slug) => {
      try {
        await getHookByToken(illustrateToken("mods", slug));
        return true;
      } catch {
        // HookNotFoundError means no run holds it. Any other failure is left
        // to start(), whose hook token refuses a duplicate anyway.
        return false;
      }
    }),
  );
  const drawing = candidates.filter((_, index) => held[index]);
  const stale = candidates.filter((_, index) => !held[index]);

  // Each draw costs image generations, so a push that would redraw many mods
  // (a style change, a bulk edit) draws nothing.
  if (stale.length > maxDrawsPerPush) {
    return Response.json(
      {
        started: [],
        skipped: [...drawing, ...stale],
        reason: `${stale.length} mods need pictures, more than the ${maxDrawsPerPush} a push may draw.`,
      },
      { status: 202 },
    );
  }

  // The hook token lets only one run per mod exist at a time: a duplicate
  // start, from a Connect retry or a second push while a draw is under way,
  // throws HookConflictError before any run is created. A mod already
  // published for its subject is not stale, so a retry after a run finished
  // does not draw it again either. Runs live in Singapore, beside the
  // functions. The attributes tag each run with what it draws, so runs can be
  // filtered by kind in the Workflow dashboard and CLI.
  const started: { slug: string; runId: string }[] = [];
  const skipped: string[] = [...drawing];
  const failed: string[] = [];
  for (const slug of stale) {
    try {
      const run = await start(
        illustrate,
        [{ kind: "mods", slug, ref: push.sha }],
        {
          hook: { token: illustrateToken("mods", slug) },
          region: "sin1",
          attributes: { kind: "mods", slug, ref: push.sha },
        },
      );
      started.push({ slug, runId: run.runId });
    } catch (error) {
      if (HookConflictError.is(error)) {
        skipped.push(slug);
      } else {
        console.error(`Could not start a draw of ${slug}:`, error);
        failed.push(slug);
      }
    }
  }

  // A start that failed for any other reason answers 502 so Connect retries;
  // the retry skips the mods started here through their hook tokens.
  if (failed.length > 0) {
    return Response.json(
      {
        started,
        skipped,
        failed,
        reason: `Could not start ${failed.join(", ")}.`,
      },
      { status: 502 },
    );
  }
  // A skipped mod is not drawn again by itself: if this push changed its
  // subject while an earlier run drew the old one, that run refuses to
  // publish the old subject, and the next push to the README draws the new
  // one. Logged, since nobody reads this answer.
  if (skipped.length > 0) {
    console.warn(
      `Not drawn, a run already holds them: ${skipped.join(", ")}. Push to mods/README.md again once it ends.`,
    );
  }
  return Response.json(
    skipped.length > 0
      ? {
          started,
          skipped,
          reason: `Already being drawn: ${skipped.join(", ")}.`,
        }
      : { started, skipped },
    { status: 202 },
  );
}
