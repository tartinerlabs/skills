# @repo/web

The skills directory site: a Next.js app that lists the skills in the validator's `collections` table, with a page for each.

```bash
pnpm --filter @repo/web dev     # http://localhost:3000
pnpm --filter @repo/web build
pnpm --filter @repo/web test
```

The pages are prerendered from the skill files at build time. Install counts, GitHub stars and the latest release load in the browser from `/api/metrics`, which caches them for an hour (a failed request for a few minutes).

## Environment variables

Every external service is optional. Without its variables the site still builds and runs, and leaves that part out.

| Variable | Used for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project key. Turns on cookieless analytics: page views, and an `install_command_copied` event (`skill`, `channel`) when someone copies an install command. | No analytics. |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog API host, e.g. `https://eu.i.posthog.com`. | `https://us.i.posthog.com`. |
| `SITE_URL` | The site's address for canonical links, the sitemap and social images, e.g. `skills.example.com`. Set it once a custom domain is live. | The project's production `*.vercel.app` address on Vercel, `http://localhost:3000` elsewhere. |
| `GITHUB_TOKEN` | A GitHub token with read access to public repositories, for the star count and latest release. | Requests go without a token, limited to 60 an hour per IP address. Build machines and functions share IPs, so the limit can run out and hide the stars and release. |

`NEXT_PUBLIC_` variables are read at build time, so a change needs a new build. Cookieless mode must also be turned on in the PostHog project settings, or PostHog drops the events.

Where the other numbers come from:

- **Install counts** come from the [skills.sh API](https://skills.sh/docs/api), which takes the Vercel OIDC token. A Vercel deployment has it once OIDC Federation is on for the project; locally, `vercel link` then `vercel env pull` writes `VERCEL_OIDC_TOKEN` to `.env.local`. Without a token, counts stay hidden. Skills with fewer than 50 installs never show a count.
- **Stars and the latest release** come from the GitHub API, with `GITHUB_TOKEN` when it is set.

## Deploying to Vercel

The site deploys as its own Vercel project, rooted at `apps/web`, with a preview deployment for every pull request and production on the `*.vercel.app` address until a custom domain is picked. `vercel.ts` holds the settings that live in code:

- **Install command**: Vercel picks pnpm from the lockfile format, which gives pnpm 9 or 10 and skips the root `devEngines` pin, so the install runs the pinned pnpm through `pnpm dlx`.
- **Ignored build step**: `turbo query affected` checks whether the site's `build` task is affected since the branch's last deployment. It reads the task inputs in `apps/web/turbo.json`, so a commit that changes only a `SKILL.md` still builds the site, while one that changes only a mod or the root docs is skipped. A branch's first deployment, or any error, builds.
- **Node.js**: no pin is needed. New Vercel projects default to Node.js 26.x, which matches the root `devEngines`; if the project's setting ever differs, change it under Settings → Build and Deployment.

Keep the pnpm and turbo versions in `vercel.ts` in step with the root `package.json`.

### One-time setup

These happen in the Vercel dashboard, once, by someone with access to the team:

1. **Create the project.** Add New → Project, import `tartinerlabs/skills` from GitHub, and set **Root Directory** to `apps/web`. The Next.js preset is detected; leave the build, install and output settings on their defaults.
2. **Keep files outside the root directory.** Under Settings → Build and Deployment → Root Directory, leave **Include files outside the root directory in the Build Step** on. The build reads the skill files under `plugins/`, the catalog in `scripts/validate-skills/` and `.release-please-manifest.json`.
3. **Turn off Vercel's own monorepo skipping.** In the same Root Directory section, set **Skip deployment** (skipping unaffected projects) to disabled. It decides by workspace dependencies, and the site does not depend on the plugin packages whose skill files it reads, so it would skip skill-only commits. The ignored build step in `vercel.ts` does this job instead.
4. **Add the environment variables** from the table above, for Production and Preview. Leave `SITE_URL` unset until a custom domain is live. `NEXT_PUBLIC_` variables need a redeploy to take effect.
5. **Check OIDC.** Under Settings → Security, make sure **Secure Backend Access with OIDC Federation** is on (the default), so deployments get the token the skills.sh install counts need.

Pull requests then get a preview deployment and a comment with its link from the Vercel GitHub app; merges to `main` deploy to production.
