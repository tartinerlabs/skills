import { problem } from "@/lib/api";
import { siteUrl } from "@/lib/site";

// Any address under /api that no endpoint answers gets a JSON problem, not
// the HTML 404 page, whatever the method.
async function notFound(
  _request: Request,
  { params }: RouteContext<"/api/[[...path]]">,
) {
  const { path = [] } = await params;
  const instance = ["/api", ...path.map(encodeURIComponent)].join("/");
  return problem(
    "endpoint_not_found",
    `No API endpoint answers at ${instance}.`,
    siteUrl,
    instance,
  );
}

export {
  notFound as DELETE,
  notFound as GET,
  notFound as PATCH,
  notFound as POST,
  notFound as PUT,
};
