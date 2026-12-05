import { defineConfig } from "vitest/config";

export default defineConfig({
  // `server-only` resolves to an empty module under this condition, as it
  // does in Next.js Server Components.
  ssr: { resolve: { conditions: ["react-server"] } },
  test: {
    include: ["src/**/*.test.ts"],
    server: { deps: { inline: ["server-only"] } },
  },
});
