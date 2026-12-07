import { get } from "@vercel/blob";
import { getToken } from "@vercel/connect";
import { createConnectWebhookVerifier } from "@vercel/connect/chat";
import { revalidateTag } from "next/cache";
import { getHookByToken, start } from "workflow/api";
import { HookConflictError } from "workflow/errors";
import { github } from "../../../lib/github";
import {
  contentsPathOnMain,
  fetchSubject,
  type IllustrationItem,
  isItemPath,
  modsReadmePath,
  subjectFilesInPush,
  subjectIn,
} from "../../../lib/illustration-subjects";
import {
  contentsText,
  type IllustrationKind,
  isStale,
  mainPushSha,
  manifestPathnameFor,
  maxDrawsPerPush,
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
// project and environment passes it, so the push body is not trusted: an item
// is drawn only when its subject at the pushed commit is also its subject on
// main.
//
// A release, or a request without an event header, clears the GitHub stats, so the latest release in
// /api/metrics updates when it ships rather than when its monthly cache runs
// out. `max` keeps serving the cached stats while the next request fetches
// fresh ones.
//
// A push to main that changes mods/README.md, any file in a skill's folder or
// a collection's .claude-plugin/plugin.json starts one illustrate run per mod, skill or plugin
// whose picture is missing or drawn from another subject. Other events are
// acknowledged and ignored, so Connect does not retry them.

const verify = createConnectWebhookVerifier();

// GitHub gives a delivery 10 seconds. start() only enqueues a run, so the
// reads are what can be slow: they all share one deadline, which leaves the
// rest of the budget to the hook lookups and the starts. A lookup that runs
// out of time is left to start(), whose hook token refuses a duplicate.
const readTimeoutMs = 4000;
const lookupTimeoutMs = 2000;

// A promise that rejects once the signal aborts, for calls that take no
// signal of their own.
function within<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      if (signal.aborted) {
        reject(signal.reason);
      }
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
    }),
  ]);
}

export async function POST(request: Request) {
  const body = await request.text();
  try {
    await verify(request, body);
  } catch {
    return new Response(null, { status: 401 });
  }

  // Connect does not document which provider headers it forwards, so each
  // early answer is logged with its reason: the runtime logs are the only
  // record of a delivery.
  const skip = (reason: string) => {
    console.info(`Nothing to draw: ${reason}.`);
    return new Response(null, { status: 204 });
  };
  const event = request.headers.get("x-github-event");
  if (event === null || event === "release") {
    revalidateTag("github", "max");
    return skip(`${event ?? "no event header"}, GitHub stats cleared`);
  }
  if (event !== "push") {
    return skip(`a ${event} event`);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return skip("the push body is not JSON");
  }
  const sha = mainPushSha(payload);
  if (sha === null) {
    // The three fields mainPushSha judges, so the log shows which one
    // refused the push.
    const seen =
      payload !== null && typeof payload === "object"
        ? JSON.stringify({
            ref: (payload as Record<string, unknown>).ref,
            after: (payload as Record<string, unknown>).after,
            deleted: (payload as Record<string, unknown>).deleted,
          }).slice(0, 300)
        : typeof payload;
    return skip(`not a push to main (${seen})`);
  }
  const touchesMods = pushTouchesModsReadme(payload) !== null;
  const files = subjectFilesInPush(payload);
  if (!touchesMods && files.length === 0) {
    return skip(`push ${sha} changes no subject file`);
  }

  // Each subject is read at the pushed commit, which the run draws from, and
  // on main, read through the GitHub API since raw.githubusercontent.com can
  // serve main from before this push. A subject that differs between them
  // belongs to an older push delivered late or again, or to a commit that is
  // not on main, and is not drawn. A skill or plugin is read on main only once
  // its subject at the commit needs a picture, so a bulk edit of subject files
  // costs one raw read each. No manifest yet means nothing is published; any
  // other read failure answers 502, so a Blob outage cannot make every item
  // look stale, and Connect retries the delivery. A failure blocks every draw
  // of the push, mods included. A file main does not answer for counts as a
  // failure too, since github() cannot tell a missing file from an outage: a
  // candidate a later push removed or moved answers 502 until Connect gives
  // up, and its draws then need another push. Each manifest is the public CDN
  // copy (`useCache` only applies to private blobs), up to a minute old, which
  // the hook lookups below make up for.
  const deadline = AbortSignal.timeout(readTimeoutMs);
  // The token is only asked for once something is read on main.
  let token: Promise<string> | undefined;
  const onMain = async (path: string) => {
    token ??= getToken("github/skills", { subject: { type: "app" } });
    const text = await within(
      token
        .then((value) => github(contentsPathOnMain(path), value))
        .then(contentsText),
      deadline,
    );
    if (text === null) {
      throw new Error(`${path} on main: no answer from GitHub`);
    }
    return text;
  };
  const manifestOf = (kind: IllustrationKind) =>
    get(manifestPathnameFor(kind), {
      access: "public",
      abortSignal: deadline,
    }).then(async (current) =>
      parseModImages(
        current?.statusCode === 200
          ? await new Response(current.stream).json()
          : {},
      ),
    );
  const timedFetch: typeof fetch = (input, init) =>
    fetch(input, { ...init, signal: deadline });

  const reads: Promise<IllustrationItem[]>[] = [];
  if (touchesMods) {
    reads.push(
      Promise.all([
        timedFetch(modsReadmeUrl(sha)).then(async (response) => {
          if (!response.ok) {
            throw new Error(`mods README: HTTP ${response.status}`);
          }
          return response.text();
        }),
        onMain(modsReadmePath),
        manifestOf("mods"),
      ]).then(([readme, main, manifest]) =>
        staleModSlugs(readme, manifest, main)
          .map((slug) => ({
            kind: "mods" as const,
            slug,
            path: modsReadmePath,
          }))
          // The steps take only lowercase slugs, so a heading the README
          // names otherwise is not started just to fail.
          .filter(isItemPath),
      ),
    );
  }
  for (const kind of ["skills", "plugins"] as const) {
    const ofKind = files.filter((file) => file.kind === kind);
    if (ofKind.length === 0) {
      continue;
    }
    reads.push(
      Promise.all([
        manifestOf(kind),
        Promise.all(ofKind.map((file) => fetchSubject(sha, file, timedFetch))),
      ]).then(async ([manifest, subjects]) => {
        const changed = ofKind.flatMap((file, index) => {
          const { subject } = subjects[index];
          return subject !== null && isStale(manifest[file.slug], subject)
            ? [{ file, subject }]
            : [];
        });
        const mains = await Promise.all(
          changed.map(({ file }) => onMain(file.path)),
        );
        return changed
          .filter(
            ({ file, subject }, index) =>
              subjectIn(file, mains[index]) === subject,
          )
          .map(({ file }) => file);
      }),
    );
  }

  let candidates: IllustrationItem[];
  try {
    candidates = (await Promise.all(reads)).flat();
  } catch (error) {
    return Response.json(
      { error: `Could not read what to draw (${error}).` },
      { status: 502 },
    );
  }

  // An item whose start token is held already has a run drawing it, and its
  // manifest entry is only updated when that run publishes. It is left out
  // here, so it neither starts twice nor counts against the cap below.
  const label = ({ kind, slug }: IllustrationItem) => `${kind}:${slug}`;
  const held = await Promise.all(
    candidates.map(async ({ kind, slug }) => {
      try {
        await within(
          getHookByToken(illustrateToken(kind, slug)),
          AbortSignal.timeout(lookupTimeoutMs),
        );
        return true;
      } catch {
        // HookNotFoundError means no run holds it. Any other failure, or a
        // lookup out of time, is left to start(), whose hook token refuses a
        // duplicate anyway.
        return false;
      }
    }),
  );
  const drawing = candidates.filter((_, index) => held[index]);
  const stale = candidates.filter((_, index) => !held[index]);

  // Each draw costs image generations, so a push that would redraw many items
  // (a style change, a bulk edit) draws nothing. The cap is shared by mods,
  // skills and plugins together.
  if (stale.length > maxDrawsPerPush) {
    console.warn(
      `Not drawn, over the limit of ${maxDrawsPerPush} a push: ${stale.map(label).join(", ")}.`,
    );
    return Response.json(
      {
        started: [],
        skipped: [...drawing, ...stale].map(label),
        reason: `${stale.length} items need pictures, more than the ${maxDrawsPerPush} a push may draw.`,
      },
      { status: 202 },
    );
  }

  // The hook token lets only one run per item exist at a time: a duplicate
  // start, from a Connect retry or a second push while a draw is under way,
  // throws HookConflictError before any run is created. An item already
  // published for its subject is not stale, so a retry after a run finished
  // does not draw it again either. Runs live in Singapore, beside the
  // functions. The attributes tag each run with what it draws, so runs can be
  // filtered by kind in the Workflow dashboard and CLI.
  const started: { kind: IllustrationKind; slug: string; runId: string }[] = [];
  const skipped: string[] = drawing.map(label);
  const failed: string[] = [];
  for (const item of stale) {
    const { kind, slug, path } = item;
    try {
      const run = await start(illustrate, [{ kind, slug, path, ref: sha }], {
        hook: { token: illustrateToken(kind, slug) },
        region: "sin1",
        attributes: { kind, slug, ref: sha },
      });
      started.push({ kind, slug, runId: run.runId });
      console.info(`Started a draw of ${label(item)}: run ${run.runId}.`);
    } catch (error) {
      if (HookConflictError.is(error)) {
        skipped.push(label(item));
      } else {
        console.error(`Could not start a draw of ${label(item)}:`, error);
        failed.push(label(item));
      }
    }
  }

  // A start that failed for any other reason answers 502 so Connect retries;
  // the retry skips the items started here through their hook tokens.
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
  // A skipped item is not drawn again by itself: if this push changed its
  // subject while an earlier run drew the old one, that run refuses to
  // publish the old subject, and the next push to its file draws the new
  // one. Logged, since nobody reads this answer.
  if (skipped.length > 0) {
    console.warn(
      `Not drawn, a run already holds them: ${skipped.join(", ")}. Push their subjects again once it ends.`,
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
