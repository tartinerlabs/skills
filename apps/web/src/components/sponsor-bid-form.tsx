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
import { io } from "next/cache";
import { catchError, type ErrorInfo } from "next/error";
import { Suspense, use, useActionState, useState } from "react";
import { placeBid } from "@/app/sponsor/actions";
import { type BidState, biddingMonth, lineLimit } from "@/lib/sponsor-bid";

const initialState: BidState = {
  errors: {},
  values: { url: "", line: "", bid: "" },
};

// The month is read in the browser: the page is prerendered, so the build's
// date would be wrong. io() keeps the read out of the static shell.
function BiddingMonth() {
  use(io());
  return (
    <p className="type-path m-0 text-muted">
      Bidding for {biddingMonth(new Date())}
    </p>
  );
}

// A bid is a public GitHub issue: the Server Action checks the fields and
// sends the browser to a prefilled issue, and the site stores nothing.
function BidForm({ minimumBid }: { minimumBid: number }) {
  const [state, formAction, pending] = useActionState(placeBid, initialState);
  const [line, setLine] = useState("");
  const sentBid = Number(state.values.bid);
  const left = lineLimit - line.length;

  return (
    <Form
      action={formAction}
      validationErrors={state.errors}
      className="flex flex-col gap-5"
    >
      <Suspense fallback={null}>
        <BiddingMonth />
      </Suspense>
      <TextField
        name="url"
        type="url"
        isRequired
        maxLength={200}
        defaultValue={state.values.url}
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
        defaultValue={state.values.line}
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
        defaultValue={
          state.values.bid === "" || Number.isNaN(sentBid) ? undefined : sentBid
        }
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
        Placing a bid takes you to a public GitHub issue, filled in with these
        details. Post it there to bid; we talk on that issue, and that is where
        to share an email or other contact if you want to.
      </p>

      <Button
        type="submit"
        variant="primary"
        isDisabled={pending}
        className="h-[52px] self-start px-6 text-base font-semibold"
      >
        {pending ? "Placing bid…" : "Place bid"}
      </Button>
    </Form>
  );
}

// A redeploy, which every sponsor change needs, replaces the action, so a
// page left open from before fails to find it. A reload loads the new one.
function BidFormError(_props: object, { error }: ErrorInfo) {
  console.error(error);
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="m-0 leading-normal text-muted">
        The bid could not be sent. The site may have been updated since this
        page opened; reload it and try again.
      </p>
      <Button variant="secondary" onPress={() => window.location.reload()}>
        Reload the page
      </Button>
    </div>
  );
}

const BidFormBoundary = catchError(BidFormError);

export function SponsorBidForm({ minimumBid }: { minimumBid: number }) {
  return (
    <BidFormBoundary>
      <BidForm minimumBid={minimumBid} />
    </BidFormBoundary>
  );
}
