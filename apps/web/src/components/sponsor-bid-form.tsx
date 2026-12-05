"use client";

import {
  Button,
  Description,
  FieldError,
  Form,
  Input,
  Label,
  NumberField,
  TextField,
} from "@heroui/react";
import { type FormEvent, useState, useSyncExternalStore } from "react";

const lineLimit = 80;
const newIssueUrl = "https://github.com/tartinerlabs/skills/issues/new";

// The first month still open for bids, as the bidder's browser sees it: bids
// close on the 25th for the month after, so from the 26th it is two months on.
function biddingMonth(): string {
  const now = new Date();
  const ahead = now.getDate() > 25 ? 2 : 1;
  return new Date(now.getFullYear(), now.getMonth() + ahead, 1).toLocaleString(
    "en-US",
    { month: "long", year: "numeric" },
  );
}

// The date doesn't need watching within a visit.
function subscribe(): () => void {
  return () => {};
}

// A bid is a public GitHub issue: the form only prefills it, and the site
// stores nothing.
export function SponsorBidForm({ minimumBid }: { minimumBid: number }) {
  const [url, setUrl] = useState("");
  const [line, setLine] = useState("");
  const [bid, setBid] = useState(Number.NaN);
  // Read in the browser only: the page is prerendered, so the build's date
  // would be wrong.
  const month = useSyncExternalStore(subscribe, biddingMonth, () => null);
  const left = lineLimit - line.length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const product = new URL(url.trim());
    const amount = Math.round(bid);
    const title = `Sponsor bid: ${product.host} — $${amount}`;
    const body = [
      `- **Month:** ${biddingMonth()}`,
      `- **Product URL:** ${product.href}`,
      `- **Line:** ${line.trim()}`,
      `- **Bid:** $${amount} a month`,
      "",
      "Bids are public. We reply on this issue to approve the bid and, if it wins, to send the invoice.",
    ].join("\n");
    const issue = `${newIssueUrl}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(issue, "_blank", "noopener,noreferrer");
  }

  return (
    <Form onSubmit={submit} className="flex flex-col gap-5">
      {month !== null && (
        <p className="type-path m-0 text-muted">Bidding for {month}</p>
      )}
      <TextField
        name="url"
        type="url"
        isRequired
        maxLength={200}
        validate={(value) => {
          try {
            return new URL(value.trim()).protocol === "https:"
              ? null
              : "Use an https:// address.";
          } catch {
            return null;
          }
        }}
        value={url}
        onChange={setUrl}
        className="flex flex-col gap-2"
      >
        <Label>Product URL</Label>
        <Input placeholder="https://example.com" />
        <FieldError />
      </TextField>

      <TextField
        name="line"
        isRequired
        maxLength={lineLimit}
        value={line}
        onChange={setLine}
        className="flex flex-col gap-2"
      >
        <Label>One line, up to {lineLimit} characters</Label>
        <Input />
        <Description>
          {line.length}/{lineLimit} characters
        </Description>
        <span aria-live="polite" className="sr-only">
          {left <= 10 ? `${left} characters left` : ""}
        </span>
        <FieldError />
      </TextField>

      <NumberField
        name="bid"
        isRequired
        minValue={minimumBid}
        step={1}
        value={bid}
        onChange={setBid}
        formatOptions={{
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }}
        className="flex flex-col gap-2"
      >
        <Label>Your bid in US dollars</Label>
        <NumberField.Group>
          <NumberField.Input />
        </NumberField.Group>
        <Description>Minimum ${minimumBid} a month.</Description>
        <FieldError />
      </NumberField>

      <p className="m-0 text-sm leading-normal text-muted">
        Placing a bid opens a public GitHub issue in a new tab, filled in with
        these details. Post it there to bid; we talk on that issue, and that is
        where to share an email or other contact if you want to.
      </p>

      <Button
        type="submit"
        variant="primary"
        className="h-[52px] self-start px-6 text-base font-semibold"
      >
        Place bid
      </Button>
    </Form>
  );
}
