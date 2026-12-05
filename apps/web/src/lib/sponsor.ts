import "server-only";
import { createClient } from "@vercel/flags-core";
import { cacheLife } from "next/cache";

// The one sponsor shown in the directory, from the Vercel Flags JSON flag
// "sponsor". The flag is read at build time from the definitions Vercel
// bundles into the build, so a change shows after the next deploy. A missing
// flag, a missing token (local builds) or a value of the wrong shape all give
// no sponsor, and the slot is hidden.

export type Sponsor = {
  name: string;
  url: string;
  line: string;
  logo?: string;
};

// US dollars per month: the lowest bid, and the fixed price that books a
// month without bidding.
export const sponsorMinimumBid = 100;
export const sponsorBookingPrice = 300;

const flagKey = "sponsor";

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= max ? trimmed : null;
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

// Keeps only the known fields; anything else in the flag is ignored.
export function parseSponsor(value: unknown): Sponsor | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const name = text(record.name, 40);
  const url = httpsUrl(record.url);
  const line = text(record.line, 80);
  if (name === null || url === null || line === null) return null;
  if (record.logo === undefined) return { name, url, line };
  const logo = httpsUrl(record.logo);
  return logo === null ? null : { name, url, line, logo };
}

export async function getSponsor(): Promise<Sponsor | null> {
  "use cache";
  // The pages stay prerendered. "max" regenerates them about every 30 days,
  // but buildStep below reads the definitions bundled into that deployment,
  // so the sponsor still changes only with a redeploy.
  cacheLife("max");

  try {
    // buildStep reads the bundled definitions (with a one-time fetch only if
    // they are missing) and never opens a stream, at build and at runtime.
    const client = createClient({ buildStep: true, disableMetrics: true });
    try {
      const result = await client.evaluate<unknown>(flagKey, null);
      return parseSponsor(result.value);
    } finally {
      await client.shutdown();
    }
  } catch {
    return null;
  }
}
