import type { VercelConfig } from "@vercel/config/v1";

// Vercel reads these before the build, so they stay plain strings. Keep the
// pnpm and turbo versions in step with the root package.json.
export const config: VercelConfig = {
  // Vercel picks pnpm from the lockfile format (pnpm 9 or 10), which ignores
  // the root devEngines pin; run the pinned pnpm instead.
  installCommand: "pnpm dlx pnpm@12.25.1 install",
  // Skip the build when nothing the site's build reads has changed since the
  // last deployment of the branch, using the task inputs in turbo.json (the
  // skill files are outside apps/web). No previous deployment, or an error,
  // builds.
  ignoreCommand:
    'if [ -n "$VERCEL_GIT_PREVIOUS_SHA" ] && pnpm dlx turbo@2.11.13 query affected --base="$VERCEL_GIT_PREVIOUS_SHA" --tasks build --packages @repo/web --exit-code > /dev/null; then exit 0; else exit 1; fi',
};
