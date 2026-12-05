// The site's name and the origin its canonical links, sitemap and social
// images point to. SITE_URL wins when set (a custom domain); on Vercel the
// production domain follows; local builds fall back to the dev server. A bare
// host in SITE_URL (skills.example.com) gets https:// like the Vercel one.
export const siteName = "Tartiner Labs skills";

function origin(): string {
  const site = process.env.SITE_URL;
  if (site) {
    return /^https?:\/\//i.test(site) ? site : `https://${site}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}

export const siteUrl = new URL(origin());
