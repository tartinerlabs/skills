import { json } from "@/lib/api";
import { openApiDocument, openApiMediaType } from "@/lib/openapi";
import { siteUrl } from "@/lib/site";

// The API's OpenAPI 3.1 description, linked from /llms.txt and
// /.well-known/api-catalog.
export function GET() {
  return json(openApiDocument(siteUrl), {
    "Content-Type": `${openApiMediaType}; charset=utf-8`,
  });
}
