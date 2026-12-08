import { apiCatalog, apiCatalogType } from "@/lib/openapi";
import { siteUrl } from "@/lib/site";

// The API catalog (RFC 9727): a linkset pointing to the OpenAPI description.
// The Link header lets a HEAD request discover it too.
export function GET() {
  return new Response(`${JSON.stringify(apiCatalog(siteUrl), null, 2)}\n`, {
    headers: {
      "Content-Type": apiCatalogType,
      Link: `<${new URL("/.well-known/api-catalog", siteUrl).href}>; rel="api-catalog"`,
    },
  });
}
