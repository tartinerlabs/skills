import { withEve } from "eve/next";
import type { NextConfig } from "next";
import {
  type ModImageView,
  manifestPathname,
  parseModImages,
} from "./src/lib/mod-images";

const acceptsMarkdown = [
  { type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" },
];

const cors = [
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" },
  { key: "Access-Control-Allow-Headers", value: "Content-Type" },
];

// The public Blob store the agent publishes to, from the `BLOB_STORE_ID` that
// connecting the store sets (`store_…`). A public store answers at its ID,
// lowercased and without the prefix. Images are allowed from it alone, so the
// site's image optimizer serves no one else's store.
const modImagesStore = /^(?:store_)?([a-z0-9]+)$/i.exec(
  process.env.BLOB_STORE_ID ?? "",
)?.[1];
const modImagesHost = modImagesStore
  ? `${modImagesStore.toLowerCase()}.public.blob.vercel-storage.com`
  : null;

// The published mod illustrations, read once per build from the manifest in
// the public Blob store and handed to the pages as MOD_IMAGES, so rendering
// never fetches. The read is a plain request for a public file, so a build
// needs no Blob credentials. Without a store or a manifest the mods simply
// show no image: a missing or broken one must never fail a build or
// `next dev`.
async function readModImages(): Promise<Record<string, ModImageView>> {
  if (!modImagesHost) {
    return {};
  }
  const source = `https://${modImagesHost}/${manifestPathname}`;
  try {
    const response = await fetch(source, { signal: AbortSignal.timeout(5000) });
    // Nothing is published yet.
    if (response.status === 404) {
      return {};
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const images = parseModImages(await response.json());
    // Only images that `images.remotePatterns` below allows: any other URL
    // would make next/image throw in development and 400 in production.
    return Object.fromEntries(
      Object.entries(images)
        .filter(([, { url }]) => {
          const { hostname, pathname, search } = new URL(url);
          return (
            hostname === modImagesHost &&
            pathname.startsWith("/mods/") &&
            search === ""
          );
        })
        .map(([slug, { url, alt }]) => [slug, { url, alt }]),
    );
  } catch (error) {
    console.warn(`Mod images: no manifest read from ${source} (${error}).`);
    return {};
  }
}

// Exported on its own so tests can read the rewrites and headers without
// starting eve.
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
  // Only the mod illustrations the eve agent publishes under mods/ in the
  // project's own store; none without a store.
  images: {
    remotePatterns: modImagesHost
      ? [
          {
            protocol: "https",
            hostname: modImagesHost,
            port: "",
            pathname: "/mods/**",
            search: "",
          },
        ]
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

// withEve awaits the config function and proxies the agent's endpoints in
// apps/web/agent.
export default withEve(
  async (): Promise<NextConfig> => ({
    ...nextConfig,
    env: { MOD_IMAGES: JSON.stringify(await readModImages()) },
  }),
);
