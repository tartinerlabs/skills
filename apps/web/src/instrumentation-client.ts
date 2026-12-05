import posthog from "posthog-js";

// PostHog runs only when the project key is set, and cookieless: nothing is
// stored in the browser, and no one is identified. PostHog counts visitors with
// a hash made on its servers, so cookieless mode must also be on in the
// PostHog project settings. Besides page views it sends uncaught errors to
// Error Tracking and the page's web vitals (LCP, INP, CLS, FCP), set here so
// the project settings cannot turn them off; the Privacy page says so too.
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key) {
  posthog.init(key, {
    api_host:
      process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "never",
    capture_exceptions: true,
    capture_performance: { web_vitals: true },
  });
}
