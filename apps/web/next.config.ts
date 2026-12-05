import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";
import { illustrationKinds, modImagesHost } from "./src/lib/mod-images";

const acceptsMarkdown = [
  { type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" },
];

const cors = [
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" },
  { key: "Access-Control-Allow-Headers", value: "Content-Type" },
];

// The public Blob store the illustration workflow publishes to. Images are
// allowed from it alone, so the site's image optimizer serves no one else's
// store.
const modImagesStoreHost = modImagesHost(process.env.BLOB_STORE_ID);

// Exported on its own so tests can read the rewrites and headers without
// the workflow build.
export const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Programs that ask for Markdown (Accept: text/markdown) get it at the
  // page's own address: the home page answers with /llms.txt, a skill, plugin
  // or mod page with its Markdown version, /plugins with /plugins.md, /mods
  // with /mods.md, and a missing page with a Markdown 404. Each skill, plugin
  // and mod page also has a Markdown version at its address plus ".md".
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: acceptsMarkdown, destination: "/llms.txt" },
        {
          source: "/skills/:name([a-z0-9-]+)",
          has: acceptsMarkdown,
          destination: "/skills/:name/markdown",
        },
        {
          source: "/plugins",
          has: acceptsMarkdown,
          destination: "/plugins.md",
        },
        {
          source: "/plugins/:name([a-z0-9-]+)",
          has: acceptsMarkdown,
          destination: "/plugins/:name/markdown",
        },
        { source: "/mods", has: acceptsMarkdown, destination: "/mods.md" },
        {
          source: "/mods/:name([a-z0-9-]+)",
          has: acceptsMarkdown,
          destination: "/mods/:name/markdown",
        },
      ],
      afterFiles: [
        {
          source: "/skills/:name([a-z0-9-]+).md",
          destination: "/skills/:name/markdown",
        },
        {
          source: "/plugins/:name([a-z0-9-]+).md",
          destination: "/plugins/:name/markdown",
        },
        {
          source: "/mods/:name([a-z0-9-]+).md",
          destination: "/mods/:name/markdown",
        },
      ],
      fallback: [
        {
          source: "/:path*",
          has: acceptsMarkdown,
          destination: "/not-found.md",
        },
      ],
    };
  },
  // The answer depends on the Accept header, so caches must keep the
  // Markdown and HTML versions apart. The Markdown routes set the header
  // themselves too: on Vercel a prerendered response keeps its own Vary and
  // this rule does not reach it.
  // The read-only JSON API, its OpenAPI description and the API catalog are
  // public and need no key, so agents running in a browser on another site
  // may read them too.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      ...["/api/:path*", "/openapi.json", "/.well-known/api-catalog"].map(
        (source) => ({ source, headers: cors }),
      ),
    ];
  },
  // The mods pages read these repository files (src/lib/mods.ts). A publish
  // revalidates the pages, so they render again on the server and need the
  // files there; a path built from `process.cwd()` is not traced on its own.
  outputFileTracingIncludes: {
    "/mods{,/**}": [
      "../../.claude-plugin/marketplace.json",
      "../../.release-please-manifest.json",
      "../../mods/package.json",
      "../../mods/README.md",
      "../../mods/*/.claude-plugin/plugin.json",
    ],
  },
  // Only the illustrations published under mods/, skills/ and plugins/ in
  // the project's own store; none without a store.
  images: {
    remotePatterns: modImagesStoreHost
      ? illustrationKinds.map((kind) => ({
          protocol: "https" as const,
          hostname: modImagesStoreHost,
          port: "",
          pathname: `/${kind}/**`,
          search: "",
        }))
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// withWorkflow compiles the "use workflow" and "use step" directives and
// generates the workflow routes under src/app/.well-known/workflow.
export default withWorkflow(nextConfig);
