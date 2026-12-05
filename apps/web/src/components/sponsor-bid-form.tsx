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
import {
  Suspense,
  use,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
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

type Prices = { minimumBid: number; bookingPrice: number };

// A bid or a booking is a public GitHub issue: the Server Action checks the
// fields and sends the browser to a prefilled issue, and the site stores
// nothing. The two submit buttons send "intent" (bid or book) with the form.
function BidForm({ minimumBid, bookingPrice }: Prices) {
  const [state, formAction, pending] = useActionState(placeBid, initialState);
  const [line, setLine] = useState("");
  // The button last pressed, to show which one is pending.
  const [intent, setIntent] = useState<"bid" | "book">("bid");
  const formRef = useRef<HTMLFormElement>(null);
  const sentBid = Number(state.values.bid);
  const left = lineLimit - line.length;

  // When the action sends errors back, move focus to the first field to fix.
  useEffect(() => {
    if (Object.keys(state.errors).length === 0) return;
    formRef.current
      ?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')
      ?.focus();
  }, [state]);

  return (
    <Form
      ref={formRef}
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

      <Button
        type="submit"
        name="intent"
        value="bid"
        variant="primary"
        onPress={() => setIntent("bid")}
        isPending={pending && intent === "bid"}
        isDisabled={pending && intent !== "bid"}
        className="h-[52px] self-start px-6 text-base font-semibold"
      >
        {pending && intent === "bid" ? "Opening GitHub…" : "Place bid"}
      </Button>

      <div className="flex flex-col gap-3 border-t border-border pt-5">
        <p className="type-path m-0 text-muted">/book</p>
        <p className="m-0 leading-normal text-muted">
          Or book it for ${bookingPrice} a month: the month is yours once we
          confirm it, and bidding for it closes. If a bid of ${bookingPrice} or
          more is already in, the bid wins.
        </p>
        {/* A booking ignores the bid, so a bid error left on that field by
            the server must not block it; the action still checks the rest. */}
        <Button
          type="submit"
          name="intent"
          value="book"
          variant="outline"
          formNoValidate
          onPress={() => setIntent("book")}
          isPending={pending && intent === "book"}
          isDisabled={pending && intent !== "book"}
          className="h-[52px] self-start px-6 text-base font-semibold"
        >
          {pending && intent === "book"
            ? "Opening GitHub…"
            : `Book for $${bookingPrice}`}
        </Button>
      </div>

      <p className="m-0 text-sm leading-normal text-muted">
        Both buttons take you to a public GitHub issue, filled in with these
        details. Post it there to bid or book; we talk on that issue, and that
        is where to share an email or other contact if you want to.
      </p>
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
        The form could not be sent. The site may have been updated since this
        page opened; reload it and try again.
      </p>
      <Button variant="secondary" onPress={() => window.location.reload()}>
        Reload the page
      </Button>
    </div>
  );
}

const BidFormBoundary = catchError(BidFormError);

export function SponsorBidForm({ minimumBid, bookingPrice }: Prices) {
  return (
    <BidFormBoundary>
      <BidForm minimumBid={minimumBid} bookingPrice={bookingPrice} />
    </BidFormBoundary>
  );
}
