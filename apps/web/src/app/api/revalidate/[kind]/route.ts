import { extractBearerToken, verifyVercelOidc } from "eve/channels/auth";
import { revalidateTag } from "next/cache";
import {
  illustrationKinds,
  illustrationTags,
} from "../../../../lib/mod-images";

// The eve agent calls this after it publishes an illustration, at
// /api/revalidate/mods, /skills or /plugins, so that kind's pages read the
// new manifest without a redeploy. `max` keeps serving the cached pages while
// the next request fetches fresh ones. The agent signs the call with this
// project's own Vercel OIDC token; anything else, or any request off Vercel,
// is refused.

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/revalidate/[kind]">,
) {
  const { kind } = await params;
  const known = illustrationKinds.find((allowed) => allowed === kind);
  if (known === undefined) {
    return new Response(null, { status: 404 });
  }
  const caller = await verifyVercelOidc(
    extractBearerToken(request.headers.get("authorization")),
  );
  if (!caller.ok) {
    return new Response(null, { status: 401 });
  }
  revalidateTag(illustrationTags[known], "max");
  return new Response(null, { status: 204 });
}
