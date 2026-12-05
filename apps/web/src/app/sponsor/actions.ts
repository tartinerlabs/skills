"use server";

import { redirect } from "next/navigation";
import { sponsorMinimumBid } from "@/lib/sponsor";
import { type BidState, bidIssue } from "@/lib/sponsor-bid";

// The bid form's action: on bad fields it returns the errors for the form to
// show; otherwise it sends the browser to the prefilled GitHub issue.
export async function placeBid(
  _previous: BidState,
  formData: FormData,
): Promise<BidState> {
  const result = bidIssue(
    {
      url: formData.get("url"),
      line: formData.get("line"),
      bid: formData.get("bid"),
    },
    sponsorMinimumBid,
    new Date(),
  );
  if ("errors" in result) return result;
  redirect(result.href);
}
