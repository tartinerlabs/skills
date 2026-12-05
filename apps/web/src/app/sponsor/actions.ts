"use server";

import { redirect } from "next/navigation";
import { sponsorBookingPrice, sponsorMinimumBid } from "@/lib/sponsor";
import { type BidState, bidIssue } from "@/lib/sponsor-bid";

// The bid form's action, for both of its buttons ("intent" is bid or book):
// on bad fields it returns the errors for the form to show; otherwise it sends
// the browser to the prefilled GitHub issue.
export async function placeBid(
  _previous: BidState,
  formData: FormData,
): Promise<BidState> {
  const result = bidIssue(
    {
      intent: formData.get("intent"),
      url: formData.get("url"),
      line: formData.get("line"),
      bid: formData.get("bid"),
    },
    { minimumBid: sponsorMinimumBid, bookingPrice: sponsorBookingPrice },
    new Date(),
  );
  if ("errors" in result) return result;
  redirect(result.href);
}
