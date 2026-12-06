import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SponsorBidForm } from "@/components/sponsor-bid-form";
import { SponsorSlotPreview } from "@/components/sponsor-slot";
import {
  getSponsor,
  isSponsorPageOpen,
  sponsorBookingPrice,
  sponsorMinimumBid,
} from "@/lib/sponsor";

// The sponsor comes from a flag read at build time, so the page is static.
export const ensureStatic = "navigation";

export const metadata: Metadata = {
  title: "Sponsor the directory",
  description:
    "One quiet sponsor slot on the skills directory, one month at a time. Bid in public on GitHub, or book the month outright at a fixed price.",
  alternates: { canonical: "/sponsor" },
  robots: { index: false, follow: true }, // Temporary: delete this line to let search engines index the page again.
};

const bidsUrl =
  "https://github.com/tartinerlabs/skills/issues?q=is%3Aissue+%28%22Sponsor+bid%22+OR+%22Sponsor+booking%22%29";

const steps = [
  {
    title: "Bid by the 25th",
    text: `Bids are open until the 25th of each month for the month after, from $${sponsorMinimumBid} a month. You can raise your bid until then, or until the month is booked.`,
  },
  {
    title: "The highest approved bid wins",
    text: "We only approve tools for people building with agents, for bids and bookings alike. If the top bid is not a fit, the next one wins.",
  },
  {
    title: "Or book it outright",
    text: `$${sponsorBookingPrice} a month takes the month once we confirm it, and bidding for that month closes. If a bid of $${sponsorBookingPrice} or more is already in, the bid wins and the booking is declined.`,
  },
  {
    title: "Paid only once the month is yours",
    text: "We send an invoice once the month is decided, or once a booking is confirmed. Nothing is charged to bid.",
  },
  {
    title: "Shown for the whole month",
    text: "The slot is marked as a sponsor and linked with rel=“sponsored”. It never affects rankings, install counts or the skills.",
  },
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default async function Page() {
  if (!(await isSponsorPageOpen())) notFound();
  const sponsor = await getSponsor();
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-10 px-[clamp(20px,4vw,56px)] pt-10 pb-24"
    >
      <div className="flex flex-col gap-6">
        <Link
          href="/"
          className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft /> All skills
        </Link>
        <h1 className="type-display-sm m-0">
          Sponsor the <span className="smear">directory.</span>{" "}
          <span className="text-muted">One slot, one month at a time.</span>
        </h1>
      </div>

      <section
        aria-labelledby="preview-heading"
        className="flex max-w-[720px] flex-col gap-4 border-b border-border pb-5"
      >
        <h2 id="preview-heading" className="type-path m-0 text-muted">
          /{sponsor === null ? "preview" : "this month"}
        </h2>
        <p className="m-0 leading-normal text-muted">
          One sponsor sits under the filters on the directory, and in the list
          of skills on small screens. No rotation, no banners.
        </p>
        <div className="max-w-[260px] rounded-3xl bg-surface p-5 shadow-surface">
          <SponsorSlotPreview sponsor={sponsor} />
        </div>
      </section>

      <section
        aria-labelledby="how-heading"
        className="flex max-w-[720px] flex-col gap-4 border-b border-border pb-5"
      >
        <h2 id="how-heading" className="type-path m-0 text-muted">
          /how it works
        </h2>
        <ol className="m-0 flex list-none flex-col gap-4 p-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-2 gap-y-1"
            >
              <span aria-hidden="true" className="type-index text-muted">
                {pad(index + 1)}
              </span>
              <h3 className="m-0 text-lg font-semibold tracking-[-0.02em]">
                {step.title}
              </h3>
              <p className="col-start-2 m-0 leading-normal text-muted">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="audience-heading"
        className="flex max-w-[720px] flex-col gap-4 border-b border-border pb-5"
      >
        <h2 id="audience-heading" className="type-path m-0 text-muted">
          /audience
        </h2>
        <p className="m-0 leading-normal text-muted">
          The directory is new. We will publish visitor and install numbers here
          once there are numbers worth showing.
        </p>
      </section>

      <section
        aria-labelledby="bid-heading"
        className="flex max-w-[720px] flex-col gap-4"
      >
        <h2 id="bid-heading" className="type-path m-0 text-muted">
          /bid or book
        </h2>
        <SponsorBidForm
          minimumBid={sponsorMinimumBid}
          bookingPrice={sponsorBookingPrice}
        />
        <a
          href={bidsUrl}
          className="link-mark type-cta self-start inline-flex items-center gap-1"
        >
          See the bids and bookings <ArrowRight />
        </a>
      </section>
    </main>
  );
}
