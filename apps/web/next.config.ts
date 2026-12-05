import type { NextConfig } from "next";

const acceptsMarkdown = [
  { type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Programs that ask for Markdown (Accept: text/markdown) get it at the
  // page's own address: the home page answers with /llms.txt, a skill page
  // with its Markdown version, and a missing page with a Markdown 404.
  // Each skill page also has a Markdown version at its address plus ".md".
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: acceptsMarkdown, destination: "/llms.txt" },
        {
          source: "/skills/:name([a-z0-9-]+)",
          has: acceptsMarkdown,
          destination: "/skills/:name/markdown",
        },
      ],
      afterFiles: [
        {
          source: "/skills/:name([a-z0-9-]+).md",
          destination: "/skills/:name/markdown",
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
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ];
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

export default nextConfig;
