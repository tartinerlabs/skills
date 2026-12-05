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
| `GITHUB_TOKEN` | A GitHub token with read access to public repositories, for the star count and latest release. | Requests go without a token, limited to 60 an hour per IP address. Build machines and functions share IPs, so the limit can run out and hide the stars and release. |

`NEXT_PUBLIC_` variables are read at build time, so a change needs a new build. Cookieless mode must also be turned on in the PostHog project settings, or PostHog drops the events.

Where the other numbers come from:

- **Install counts** come from the [skills.sh API](https://skills.sh/docs/api), which takes the Vercel OIDC token. A Vercel deployment has it once OIDC Federation is on for the project; locally, `vercel link` then `vercel env pull` writes `VERCEL_OIDC_TOKEN` to `.env.local`. Without a token, counts stay hidden. Skills with fewer than 50 installs never show a count.
- **Stars and the latest release** come from the GitHub API, with `GITHUB_TOKEN` when it is set.
