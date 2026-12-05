import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

// GitHub calls this through a repository webhook for Releases whose secret is
// GITHUB_WEBHOOK_SECRET, so the latest release in /api/metrics updates when a
// release ships rather than when its monthly cache runs out. `max` keeps
// serving the cached stats while the next request fetches fresh ones. Without
// the secret, or with a wrong signature, it refuses the request.

function isSigned(
  body: string,
  signature: string | null,
  secret: string,
): boolean {
  if (signature === null) {
    return false;
  }
  const digest = createHmac("sha256", secret).update(body).digest("hex");
  const expected = Buffer.from(`sha256=${digest}`);
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const body = await request.text();
  if (
    !secret ||
    !isSigned(body, request.headers.get("x-hub-signature-256"), secret)
  ) {
    return new Response(null, { status: 401 });
  }
  // GitHub sends a ping when the webhook is created; only releases revalidate.
  if (request.headers.get("x-github-event") === "release") {
    revalidateTag("github", "max");
  }
  return new Response(null, { status: 204 });
}
