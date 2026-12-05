import assert from "node:assert/strict";
import { test } from "vitest";
import { nextConfig } from "../../next.config";
import { type InfoPage, infoPages } from "./pages";

test("the About, Contact and Privacy pages each say enough", () => {
  const pages: InfoPage[] = Object.values(infoPages);
  assert.deepEqual(
    pages.map((page) => page.path),
    ["/about", "/contact", "/privacy"],
  );
  for (const page of pages) {
    const text = page.sections
      .flatMap((section) => section.paragraphs)
      .join(" ");
    assert.ok(text.length >= 500, `${page.path}: ${text.length} characters`);
  }
});

test("pages answer in Markdown when the request accepts it", async () => {
  const rewrites = await nextConfig.rewrites?.();
  assert.ok(rewrites && !Array.isArray(rewrites));
  const negotiated = [
    ...(rewrites.beforeFiles ?? []),
    ...(rewrites.fallback ?? []),
  ].map((rewrite) => {
    const [has] = rewrite.has ?? [];
    assert.ok(has?.type === "header" && has.key === "accept");
    assert.ok(has.value);
    const accept = new RegExp(`^${has.value}$`);
    assert.ok(accept.test("text/markdown"));
    assert.ok(accept.test("text/html;q=0.8, text/markdown, */*;q=0.1"));
    assert.ok(!accept.test("text/html,application/xhtml+xml,*/*;q=0.8"));
    return [rewrite.source, rewrite.destination];
  });
  assert.deepEqual(negotiated, [
    ["/", "/llms.txt"],
    ["/skills/:name([a-z0-9-]+)", "/skills/:name/markdown"],
    ["/plugins", "/plugins.md"],
    ["/plugins/:name([a-z0-9-]+)", "/plugins/:name/markdown"],
    ["/mods", "/mods.md"],
    ["/mods/:name([a-z0-9-]+)", "/mods/:name/markdown"],
    ["/:path*", "/not-found.md"],
  ]);

  const headers = await nextConfig.headers?.();
  // The public API and its descriptions allow any origin; pages don't.
  const cors = [
    { key: "Access-Control-Allow-Origin", value: "*" },
    { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" },
    { key: "Access-Control-Allow-Headers", value: "Content-Type" },
  ];
  assert.deepEqual(headers, [
    { source: "/:path*", headers: [{ key: "Vary", value: "Accept" }] },
    { source: "/api/:path*", headers: cors },
    { source: "/openapi.json", headers: cors },
    { source: "/.well-known/api-catalog", headers: cors },
  ]);
});
