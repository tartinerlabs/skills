import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Each skill page has a Markdown version at the page's address plus ".md".
  async rewrites() {
    return [
      {
        source: "/skills/:name([a-z0-9-]+).md",
        destination: "/skills/:name/markdown",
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
