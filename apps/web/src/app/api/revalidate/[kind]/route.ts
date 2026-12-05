import { createConnectWebhookVerifier } from "@vercel/connect/chat";
import { revalidateTag } from "next/cache";
import {
  illustrationKinds,
  illustrationTags,
} from "../../../../lib/mod-images";

// The illustrate-mod workflow calls this after it publishes an illustration,
// at /api/revalidate/mods, /skills or /plugins, so that kind's pages read the
// new manifest without a redeploy. `max` keeps serving the cached pages while
// the next request fetches fresh ones. The workflow signs the call with this
// project's own Vercel OIDC token. The verifier accepts only an unexchanged
// token from oidc.vercel.com for this project and environment, so anything
// else, or any request off Vercel where those variables are unset, is refused.
const verify = createConnectWebhookVerifier();

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/revalidate/[kind]">,
) {
  const { kind } = await params;
  const known = illustrationKinds.find((allowed) => allowed === kind);
  if (known === undefined) {
    return new Response(null, { status: 404 });
  }
  // The verifier throws on a missing or rejected token and only reads the
  // header, so the body is never needed.
  const verified = await Promise.resolve(verify(request, "")).catch(
    () => false,
  );
  if (!verified) {
    return new Response(null, { status: 401 });
  }
  revalidateTag(illustrationTags[known], "max");
  return new Response(null, { status: 204 });
}
