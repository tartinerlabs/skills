import { notFoundMarkdown } from "@/lib/markdown";
import { siteUrl } from "@/lib/site";

// The 404 for programs that ask for Markdown: next.config.ts rewrites any
// missing page here when the request says Accept: text/markdown.
export function GET() {
  return new Response(notFoundMarkdown(siteUrl), {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
    },
  });
}
