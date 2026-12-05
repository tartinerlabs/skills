// A sponsor bid is a public GitHub issue: the /sponsor form's Server Action
// checks the fields, then sends the browser to a prefilled new issue. The
// site stores nothing.

const newIssueUrl = "https://github.com/tartinerlabs/skills/issues/new";
const urlLimit = 200;
export const lineLimit = 80;
const bidLimit = 1_000_000;

// What the form gets back from a bid with bad fields: the errors, and the
// values as sent, because React resets a form after its action runs.
export type BidState = {
  errors: Record<string, string>;
  values: { url: string; line: string; bid: string };
};

// The first month still open for bids: bids close on the 25th for the month
// after, so from the 26th it is two months on.
export function biddingMonth(now: Date): string {
  const ahead = now.getDate() > 25 ? 2 : 1;
  return new Date(now.getFullYear(), now.getMonth() + ahead, 1).toLocaleString(
    "en-US",
    { month: "long", year: "numeric" },
  );
}

function field(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function bidIssue(
  fields: {
    url: FormDataEntryValue | null;
    line: FormDataEntryValue | null;
    bid: FormDataEntryValue | null;
  },
  minimumBid: number,
  now: Date,
): BidState | { href: string } {
  const errors: Record<string, string> = {};

  const url = field(fields.url);
  let product: URL | null = null;
  try {
    product = new URL(url);
  } catch {}
  if (product === null || url.length > urlLimit) {
    errors.url = `Enter the full address, up to ${urlLimit} characters.`;
  } else if (product.protocol !== "https:") {
    errors.url = "Use an https:// address.";
  }

  const line = field(fields.line);
  if (line.length === 0 || line.length > lineLimit) {
    errors.line = `Write one line, up to ${lineLimit} characters.`;
  }

  const bid = Number(field(fields.bid));
  if (!Number.isInteger(bid) || bid < minimumBid || bid > bidLimit) {
    errors.bid = `Bid whole dollars, at least $${minimumBid}.`;
  }

  if (product === null || Object.keys(errors).length > 0) {
    return {
      errors,
      // Sent back to the browser, so no longer than the fields allow.
      values: {
        url: url.slice(0, urlLimit),
        line: line.slice(0, lineLimit),
        bid: field(fields.bid).slice(0, 12),
      },
    };
  }

  const title = `Sponsor bid: ${product.host} — $${bid}`;
  const body = [
    `- **Month:** ${biddingMonth(now)}`,
    `- **Product URL:** ${product.href}`,
    `- **Line:** ${line}`,
    `- **Bid:** $${bid} a month`,
    "",
    "Bids are public. We reply on this issue to approve the bid and, if it wins, to send the invoice.",
  ].join("\n");
  return {
    href: `${newIssueUrl}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`,
  };
}
