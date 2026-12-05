import { createConnectWebhookVerifier } from "@vercel/connect/chat";
import { revalidateTag } from "next/cache";

// Vercel Connect forwards GitHub's release events here from the `github/skills`
// connector, so the latest release in /api/metrics updates when a release
// ships rather than when its monthly cache runs out. `max` keeps serving the
// cached stats while the next request fetches fresh ones. Connect signs each
// forwarded request with a Vercel OIDC token for this project and environment;
// anything else, or any request off Vercel, is refused.

const verify = createConnectWebhookVerifier();

export async function POST(request: Request) {
  const body = await request.text();
  try {
    await verify(request, body);
  } catch {
    return new Response(null, { status: 401 });
  }
  revalidateTag("github", "max");
  return new Response(null, { status: 204 });
}
