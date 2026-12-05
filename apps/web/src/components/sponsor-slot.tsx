"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { useId } from "react";
import type { Sponsor } from "@/lib/sponsor";

// Only when analytics is set up (see instrumentation-client.ts). It records
// the click and nothing else: the skills list doesn't change.
function trackClick(sponsor: Sponsor) {
  if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
    posthog.capture("sponsor_clicked", { sponsor: sponsor.name });
  }
}

// The logo, or the first letter of the name when there is none. The name is
// always written beside it, so both stay out of the accessibility tree. The
// logo is a small image from the sponsor's own server: `unoptimized` serves it
// as it is, so no remote pattern is needed and it is never proxied through
// this site.
function SponsorMark({ name, logo }: { name: string; logo?: string }) {
  if (logo !== undefined) {
    return (
      <Image
        unoptimized
        src={logo}
        alt=""
        width={20}
        height={20}
        referrerPolicy="no-referrer"
        className="size-5 shrink-0 rounded-md object-contain"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="type-nav grid size-5 shrink-0 place-items-center rounded-md bg-default text-foreground"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

const sponsoredLink = {
  rel: "sponsored noopener noreferrer",
  target: "_blank",
} as const;

const standIn = {
  name: "Your product",
  line: "One plain line about what it does, up to 80 characters.",
};

// The slot itself: the sponsor, or a stand-in (no link) for the preview on
// /sponsor when the slot is free.
function SlotBody({
  sponsor,
  className,
}: {
  sponsor: Sponsor | null;
  className: string;
}) {
  const labelId = useId();
  const name = sponsor?.name ?? standIn.name;
  const nameRow = (
    <>
      <SponsorMark name={name} logo={sponsor?.logo} />
      <span className="inline-flex items-center gap-1">
        {name} <ArrowUpRight size={16} aria-hidden="true" />
        {sponsor !== null && (
          <span className="sr-only"> (sponsor, opens in a new tab)</span>
        )}
      </span>
    </>
  );
  const nameClass =
    "flex items-center gap-2.5 self-start font-semibold tracking-[-0.01em]";

  return (
    <section aria-labelledby={labelId} className={className}>
      <span id={labelId} className="type-path text-muted">
        /supported by
      </span>
      {sponsor === null ? (
        <span className={nameClass}>{nameRow}</span>
      ) : (
        <a
          href={sponsor.url}
          {...sponsoredLink}
          onClick={() => trackClick(sponsor)}
          className={`${nameClass} hover:underline`}
        >
          {nameRow}
        </a>
      )}
      <p className="m-0 text-[0.8125rem] leading-normal text-muted">
        {sponsor?.line ?? standIn.line}
      </p>
      <Link
        href="/sponsor"
        className="type-nav self-start text-muted hover:text-foreground inline-flex items-center gap-1"
      >
        /sponsor <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

// Desktop: one quiet sponsor under the filters.
export function SponsorSlot({ sponsor }: { sponsor: Sponsor }) {
  return (
    <SlotBody
      sponsor={sponsor}
      className="hidden flex-col gap-2 border-t border-separator pt-5 md:flex"
    />
  );
}

// The same slot at every width, for the preview on /sponsor.
export function SponsorSlotPreview({ sponsor }: { sponsor: Sponsor | null }) {
  return <SlotBody sponsor={sponsor} className="flex flex-col gap-2" />;
}

// Below md: one row in the skills list, styled like the rows around it.
export function SponsorRow({ sponsor }: { sponsor: Sponsor }) {
  return (
    <li
      data-sponsor=""
      className="relative flex min-h-11 flex-col gap-[3px] border-b border-separator px-[22px] py-3.5 transition-colors last:border-b-0 hover:bg-surface-secondary has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-focus md:hidden"
    >
      <span className="type-path flex justify-between text-muted">
        <span>/supported by</span>
        <span>sponsor</span>
      </span>
      <a
        href={sponsor.url}
        {...sponsoredLink}
        onClick={() => trackClick(sponsor)}
        className="flex items-center gap-2.5 text-[1.0625rem] font-semibold tracking-[-0.02em] outline-none after:absolute after:inset-0 after:content-['']"
      >
        <SponsorMark name={sponsor.name} logo={sponsor.logo} />
        <span className="inline-flex items-center gap-1">
          {sponsor.name} <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> (sponsor, opens in a new tab)</span>
        </span>
      </a>
      <p className="m-0 text-[0.8125rem] text-muted">{sponsor.line}</p>
    </li>
  );
}
