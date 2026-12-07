# @repo/web

The skills directory site: a Next.js app that lists the skills in the validator's `collections` table, the plugins that install them and the Claude Code mods, with a page for each.

```bash
pnpm --filter @repo/web dev     # http://localhost:3000
pnpm --filter @repo/web build
pnpm --filter @repo/web test
```

The pages are prerendered from the skill files at build time. Besides the directory and the skill pages there is a guide page per audience (`/for/designers`) and per goal (`/goals/launch-an-app`): the skills on each come from the `audience` and `goal` in their `SKILL.md`, and the words written for each page are in `src/lib/landing.ts`. Each collection is also a plugin, with an index at `/plugins` and a page per plugin (`/plugins/workflow`) that lists its skills and installs them all in one go. xcode-skills is left out. The plain-language words for each plugin are in `src/lib/plugins.ts`; the skills and counts come from the catalog. The mods have an index at `/mods` and a page each (`/mods/git-status`), read by `src/lib/mods.ts`: the mods in `.claude-plugin/marketplace.json` in its order, each mod's name, description and settings from its `plugin.json`, where it shows, its first paragraph and its sample output from `mods/README.md`, and their version from the `mods` line of `.release-please-manifest.json`. `/stats` gathers the numbers on one page: headline totals, install-step copies per week, every skill ranked by installs, installs per plugin and copies per agent, with a three-card summary of it on the home page. Its charts are HeroUI Pro's (`@heroui-pro/react`, drawn with recharts); `globals.css` imports only the chart styles. Install counts, copy counts, GitHub stars and the latest release load in the browser from `/api/metrics`, which caches each source, failures included, for up to 30 days and refreshes with every deployment. Vercel Connect forwards GitHub release events to `/api/revalidate`, so the latest release shows as soon as it ships, and pushes, which draw the illustrations (below).

For AI assistants and other programs that read pages as text, each skill, plugin and mod page has a Markdown version at its address plus `.md` (`/skills/commit.md`, `/plugins/workflow.md`, `/mods/git-status.md`), `/plugins` has `/plugins.md`, `/mods` has `/mods.md`, and `/llms.txt` lists every skill, plugin and mod. Both are prerendered too, from `src/lib/markdown.ts`. A request with `Accept: text/markdown` gets Markdown at the page's own address (rewrites in `next.config.ts`): the home page answers with `/llms.txt`, a skill, plugin or mod page (`/skills/<name>`, `/plugins/<name>`, `/mods/<name>`) with its Markdown version, `/plugins` with `/plugins.md`, `/mods` with `/mods.md`, and a missing page with a Markdown 404. `/llms.txt` also says when to use the skills. The About, Contact and Privacy pages come from `src/lib/pages.ts`; the privacy text describes what the code does, so change them together. The pages also carry schema.org JSON-LD: the lists of skills, plugins and mods on the home page, the list of plugins on `/plugins` and of mods on `/mods`, the plugin, its skills and its breadcrumb on each plugin page, the mod and its breadcrumb on each mod page, and the skill, its common questions and its breadcrumb (through its plugin) on each skill page. The questions and their answers come from `src/lib/questions.ts`, for the page and its Markdown version alike.

## Environment variables

Every external service is optional. Without its variables the site still builds and runs, and leaves that part out.

| Variable | Used for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project key. Turns on cookieless analytics: page views, web vitals, uncaught browser errors (to Error Tracking), and an `install_command_copied` event (`skill` or `plugin`, plus `channel`) when someone copies an install command. | No analytics. |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog API host, e.g. `https://eu.i.posthog.com`. | `https://us.i.posthog.com`. |
| `POSTHOG_PERSONAL_API_KEY` | A PostHog personal API key with the `query:read` scope, kept on the server, for the copy counts on skill pages. | No copy counts. |
| `POSTHOG_PROJECT_ID` | The PostHog project to read the copy counts from. | No copy counts. |
| `POSTHOG_API_HOST` | PostHog app host for reading, e.g. `https://eu.posthog.com`. | `https://us.posthog.com`. |
| `SITE_URL` | The site's address for canonical links, the sitemap and social images, e.g. `skills.example.com`. Set it once a custom domain is live. | The project's production `*.vercel.app` address on Vercel, `http://localhost:3000` elsewhere. |

`NEXT_PUBLIC_` variables are read at build time, so a change needs a new build. Cookieless mode must also be turned on in the PostHog project settings, or PostHog drops the events.

Where the other numbers come from:

- **Install counts** come from the [skills.sh API](https://skills.sh/docs/api), which requires the Vercel OIDC token. A Vercel deployment has it once OIDC Federation is on for the project; locally, `vercel link` then `vercel env pull` writes `VERCEL_OIDC_TOKEN` to `.env.local`. Without a token, counts stay hidden. Skills with fewer than 50 installs never show a count.
- **Copy counts** come from PostHog: the `install_command_copied` events counted by skill and agent. A skill page shows the count for the agent picked, from 10 copies up. The stats page adds them up per agent, and shows the events of any kind (skill, plugin or mod) per week for the last twelve full weeks.
- **HeroUI Pro** is a licensed package: its post-install step downloads the components, using your `heroui-pro login` locally and the `HEROUI_AUTH_TOKEN` environment variable (a CI/CD token from the HeroUI dashboard) in GitHub Actions and on Vercel. Without either, the install succeeds but the build cannot find the chart components.
- **Stars and the latest release** come from the GitHub API. The requests carry a short-lived installation token from the `github/skills` Vercel Connect connector, which lifts the 60-an-hour limit for unauthenticated requests that build machines and functions share. Like the install counts, this needs the Vercel OIDC token; without it the stars and release stay hidden.

## Sponsor

The directory can show one sponsor at a time: under the filters on wide screens, and as a row after the third skill on narrow ones, with a link to `/sponsor`. It comes from a Vercel Flags JSON flag with the key `sponsor`, read at build time by `src/lib/sponsor.ts` from the flag definitions Vercel bundles into the build. Its default is `null`, no sponsor. The value has this shape:

```json
{
  "name": "Example",
  "url": "https://example.com",
  "line": "One plain line about what they make.",
  "logo": "https://example.com/logo.svg"
}
```

- `name`: 1 to 40 characters.
- `url`: an absolute `https:` address. The link opens in a new tab with `rel="sponsored noopener noreferrer"`, and a click sends a `sponsor_clicked` event (`sponsor`, the name) to PostHog.
- `line`: 1 to 80 characters.
- `logo`: optional, an absolute `https:` address. Without it the slot shows the first letter of the name.

Text is trimmed and other fields are ignored. When the flag is missing, is `null`, or has the wrong shape, or the build cannot read the flags (a local build without a token), the slot is hidden on the directory pages and the build carries on.

The value is fixed when the site builds, so a change shows after a redeploy. With the Vercel CLI, from `apps/web` once it is linked:

```bash
vercel flags update sponsor --add-variant '<json>=Sponsor'   # the first sponsor
vercel flags inspect sponsor                                  # lists the variant ids
vercel flags update sponsor --variant <id> --value '<json>'   # a later sponsor
vercel flags set sponsor -e production --variant <id>         # or the None variant to hide the slot
vercel redeploy <production-deployment-url>
```

The flag already exists. Production and preview serve `None` (`null`); development always serves the `Example` variant, a sample sponsor, so the slot shows when you work locally.

`/sponsor` sells that slot a month at a time in two ways, both through a prefilled public GitHub issue: a bid, where the highest approved bid by the 25th wins the month after, or a booking at a fixed price, which takes the month once confirmed and closes bidding for it, unless a bid has already reached that price. The minimum bid and the booking price are `sponsorMinimumBid` and `sponsorBookingPrice` in `src/lib/sponsor.ts`.

A second flag, the boolean `sponsor-page`, opens `/sponsor`. It is read at build time the same way. While it is off, or the build cannot read the flags, `/sponsor` is not found, the bid form's action refuses, and the footer and the sitemap leave the page out, and the sponsor slot drops its `/sponsor` link. Production and preview serve Off; development always serves On. To open the page, run `vercel flags targeting enable sponsor-page -e production --default-variant true` and redeploy.

## Illustrations

Mod, skill and plugin pages can show an illustration. Pictures are drawn by one [Workflow SDK](https://workflow-sdk.dev) workflow in `src/workflows/illustrate`, the same for all three kinds, and only when a push to `main` changes a subject. There is no chat and no button: to draw or redraw a picture, edit its subject and push.

Each kind keeps its subjects in the repo:

- **Mods**: the `<!-- illustration: … -->` comment under the mod's heading in `mods/README.md`.
- **Skills**: `metadata.illustration` in the skill's `SKILL.md`.
- **Plugins**: `metadata.illustration` in the collection's `plugins/<collection>/.claude-plugin/plugin.json`. xcode-skills has none.

Vercel Connect forwards every push to `/api/revalidate` on the production deployment. On a push to `main` the route gathers the mods when it changes `mods/README.md`, and the skills with any file changed in their folder and the plugins whose `.claude-plugin/plugin.json` it changes. It reads each subject at that commit and on `main` (through GitHub, with the connector's token) and that kind's `manifest.json` from the Blob store, and picks the ones whose subject changed or that have no picture yet. A subject that differs between the pushed commit and `main` is left alone, so a late or repeated delivery of an older push, or a commit that never reached `main`, draws nothing; neither does a removed subject. One that already has a run drawing it is skipped and does not count towards the limit: only one run at a time may hold its start token, so a second push while it draws does not start another. Of the rest, it draws at most three per push across all three kinds together; with more than three it draws none, so a large rewrite never runs up a bill by itself. Split it over several pushes instead. Each picked mod, skill or plugin gets its own workflow run, started in Singapore (`sin1`). A push that changes no subject file starts nothing.

A skipped one is not drawn later by itself. If the push changed its subject while an earlier run was drawing the old one, that run refuses to publish the old subject, and the new one is drawn by the next push that changes its subject file once the run has ended. One whose draft failed review also stays without a picture for its subject, and counts towards the limit on every push that changes its subject file, until its subject is edited.

A subject is only drawn when a push changes its file, so subjects already on `main` before a kind's first picture, or added more than three at a time, wait for a push that touches their files. To fill them in, push small edits to their subject files, three at most per push (a reworded subject, or the same file touched again).

Every read must succeed, or the route answers 502 and Connect retries the delivery: one unreadable file blocks every draw of that push, mods included. A skill or plugin is read on `main` only when its subject needs a picture, but a GitHub error cannot tell a missing file from an outage, so a candidate that a later push removed or moved answers 502 on every retry. Its other draws then need another push.

Each run goes through the same steps in code:

1. **Draw.** The prompt is the shared style in `src/lib/mod-images.ts` plus the subject, read at the pushed commit. The image comes from AI SDK `generateImage` through AI Gateway and is uploaded to `<kind>/<slug>-<hash>.webp` (`mods/`, `skills/` or `plugins/`) in the public Blob store. A retried step, or a later run for the same subject, reuses an upload that already exists. The SDK's own retries are off and the step retries once, so a draft costs at most two image generations: the second only when the step fails after the model answered and before the upload landed.
2. **Review.** One model call looks at the draft (no text, no logos, only the three colours, cobalt kept to one idea, featureless people, the main object not cropped) and answers with a verdict. A draft that fails is not published, and the run reports which checks failed. There is one draft per run: to try again, edit the subject and push.
3. **Publish** a draft that passes: check that `main` still has the subject it was drawn from, and refuse if it no longer does, then rewrite that kind's `<kind>/manifest.json` in the store, recording the subject, and wait until the store serves the new copy (usually under a minute). Runs of the same kind take turns, since each write waits for the store's copy to show the one before.
4. **Refresh the pages.** The run calls `/api/revalidate/<kind>` on the production site, signed with the project's own Vercel OIDC token, so there is no secret to set. When the same push also redeploys the site and that deployment goes live after the refresh, it may show the previous picture until the next refresh or deployment. A push that changes only skill files skips the build (the `ignoreCommand` in `vercel.ts`), so for a skill the refresh is what brings the picture to its pages. The pages regenerate on the next visit and show the picture from the one after.

The hash changes with the prompt, so every image URL can be cached forever. Changing the image model or the shared style does not redraw anything, since only the subject is compared; to redraw a picture, change its subject. The pages read each manifest through a cached function in `src/lib/mods.ts`, tagged `mod:images`, `skill:images` or `plugin:images`, so they stay prerendered; a missing manifest or entry means no image, never a failed build. Turborepo never caches the site's build (`cache: false` in `turbo.json`): the manifests live outside the repo, so Turbo could replay a build prerendered with old images.

Runs show in the Vercel dashboard under the project's **Observability → Workflows**, with each step, its retries and its result. A run belongs to the deployment that started it, so a redeploy does not change a run already going. Locally, `next dev` runs workflows on the Local World, which keeps its runs in `.workflow-data/`; `pnpm --filter @repo/web exec workflow inspect runs --web` shows them. AI Gateway needs `VERCEL_OIDC_TOKEN` in `.env.local`, from `vercel env pull` (it lasts about 12 hours), or `AI_GATEWAY_API_KEY`; Blob needs `BLOB_STORE_ID` with that token, or `BLOB_READ_WRITE_TOKEN`. A local run cannot refresh the production site, so what it publishes shows after the next deployment.

| Variable | Read by | Used for |
| --- | --- | --- |
| `BLOB_STORE_ID` | The workflow, the site and the build (`next.config.ts`) | The Blob store to publish to, as `store_…`. `@vercel/blob` uses it with the project's OIDC token, so no read-write token is needed. The site derives the store's public address from it, reads `mods/manifest.json`, `skills/manifest.json` and `plugins/manifest.json` there, and allows images from this store only. Without it, nothing has an image. Add it by hand if connecting the store does not set it. |

AI Gateway needs no variable on Vercel: the workflow reaches it with the project's OIDC token.

One-time setup, in the Vercel dashboard:

**Create a public Blob store** under Storage and connect it to this project, for Production, Preview and Development, so `vercel env pull` brings `BLOB_STORE_ID` for drawing locally.

## IndexNow

IndexNow tells Bing, Yandex, Seznam, Naver and the other engines that take part (not Google) which pages changed, so they crawl them sooner. The key is public by design: the site serves it at `/37f11aa6bb3f9c4d83836d1dfe6d1e16.txt` from `public/`, and its contents must stay exactly the file's name without `.txt`.

Submit from your own machine with the `index-now` command from [tartinerlabs/mcp](https://github.com/tartinerlabs/mcp) once the production deployment is live. IndexNow rate-limits requests from cloud addresses, so a Vercel function or a CI job gets HTTP 429. This sends every page in the sitemap; after a small change, pass only the changed URLs:

```bash
index-now submit $(curl -s https://skills.tartinerlabs.com/sitemap.xml | grep -o '<loc>[^<]*' | cut -c6-) --key 37f11aa6bb3f9c4d83836d1dfe6d1e16
```

## Deploying to Vercel

The site deploys as its own Vercel project, rooted at `apps/web`, with a preview deployment for every pull request and production on the `*.vercel.app` address until a custom domain is picked. `vercel.ts` sets two things: functions run in Singapore (`sin1`), and an `ignoreCommand` skips the build when a commit changes only skill files (`plugins/*/skills/**` or `xcode-skills/`). Skill changes reach the site with the next deployment, at the latest when the release PR merges, since it bumps `plugins/*/plugin.json` and `.release-please-manifest.json`. Install and build use Vercel's defaults.

- **Node.js**: no pin is needed. New Vercel projects default to Node.js 26.x, which matches the root `devEngines`; if the project's setting ever differs, change it under Settings → Build and Deployment.

### One-time setup

These happen in the Vercel dashboard, once, by someone with access to the team:

1. **Create the project.** Add New → Project, import `tartinerlabs/skills` from GitHub, and set **Root Directory** to `apps/web`. The Next.js preset is detected; leave the build, install and output settings on their defaults.
2. **Keep files outside the root directory.** Under Settings → Build and Deployment → Root Directory, leave **Include files outside the root directory in the Build Step** on. The build reads the skill files under `plugins/`, the mods under `mods/`, the catalog in `packages/catalog/`, `.claude-plugin/marketplace.json` and `.release-please-manifest.json`.
3. **Turn off Vercel's own monorepo skipping.** In the same Root Directory section, set **Skip deployment** (skipping unaffected projects) to disabled. It decides by workspace dependencies, and the site does not depend on the plugin packages whose files it reads, so it would skip mod, manifest and release commits too. The `ignoreCommand` in `vercel.ts` does the skipping instead.
4. **Add the environment variables** from the table above, for Production and Preview. Leave `SITE_URL` unset until a custom domain is live. `NEXT_PUBLIC_` variables need a redeploy to take effect.
5. **Check OIDC and system variables.** Under Settings → Security, make sure **Secure Backend Access with OIDC Federation** is on (the default), so deployments get the token the skills.sh install counts, Vercel Connect, Blob, AI Gateway and the refresh call need. Under Settings → Environment Variables, select **Enable access to System Environment Variables**: the Workflow SDK recognises a Vercel deployment by `VERCEL_DEPLOYMENT_ID`, and without it the build and the runs fall back to the Local World, which fails on a deployment's read-only filesystem.
6. **Connect GitHub.** From `apps/web`, run `vercel connect create github --name skills --triggers --trigger-event release --trigger-path /api/revalidate` and install the GitHub App it creates on `tartinerlabs/skills`, giving it only **Contents: read** and **Metadata: read**. The connector, `github/skills`, issues the tokens for the GitHub API and forwards each release to `/api/revalidate` on the production deployment. Without it the stars and latest release stay hidden.
7. **Forward pushes too.** Illustrations start from a push, so the connector must also forward `push` events. Change its events through the API, with the connector's id from `vercel connect list`:

   ```bash
   vercel api /v2/connect/connectors/<id> -X PATCH --input - <<< '{"events":["release","push"]}'
   ```

   `vercel connect update` cannot change a connector's events. If Connect does not subscribe the GitHub App to it, turn on **Push** under the App's **Permissions & events** on GitHub. A push to any branch then costs one Connect trigger (Hobby includes 1,000 a month), whether or not it changes a subject; only a push to `main` that changes a subject file starts draws, one workflow run per mod, skill or plugin. Without this step, nothing is drawn.

Pull requests then get a preview deployment and a comment with its link from the Vercel GitHub app; merges to `main` deploy to production.
