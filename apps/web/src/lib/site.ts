// The site's name and the origin its canonical links, sitemap and social
// images point to. SITE_URL wins when set (a custom domain); on Vercel the
// production domain follows; local builds fall back to the dev server.
export const siteName = "Tartiner Labs skills";

function origin(): string {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}

export const siteUrl = new URL(origin());
