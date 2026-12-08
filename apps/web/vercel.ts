import type { VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  regions: ["sin1"],
  // The release branch only carries version bumps, which never change the site.
  git: { deploymentEnabled: { release: false } },
  // Skip the build when a commit only touches skill files. Exit 0 skips,
  // anything else builds, so a missing parent commit still deploys.
  ignoreCommand:
    "git diff --quiet HEAD^ HEAD -- ':(top)' ':(top,glob,exclude)plugins/*/skills/**'",
};
