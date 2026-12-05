import { extractBearerToken, verifyVercelOidc } from "eve/channels/auth";
import { revalidateTag } from "next/cache";
import { modImagesTag } from "@/lib/mod-images";

// The eve agent calls this after it publishes a mod illustration, so the mods
// pages read the new manifest without a redeploy. `max` keeps serving the
// cached pages while the next request fetches fresh ones. The agent signs the
// call with this project's own Vercel OIDC token; anything else, or any
// request off Vercel, is refused.

export async function POST(request: Request) {
  const caller = await verifyVercelOidc(
    extractBearerToken(request.headers.get("authorization")),
  );
  if (!caller.ok) {
    return new Response(null, { status: 401 });
  }
  revalidateTag(modImagesTag, "max");
  return new Response(null, { status: 204 });
}
