"use client";

import { Chip, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import type { ModImageView } from "@/lib/mod-images";

type ModCard = {
  name: string;
  title: string;
  summary: string;
  places: string[];
  shows: string[];
  image: ModImageView | null;
};

const everywhere = "all";

// The /mods cards with a "Works in" filter. The filter offers only the places
// some mod uses, so it never leads to an empty list.
export function ModList({ mods }: { mods: ModCard[] }) {
  const [worksIn, setWorksIn] = useState(everywhere);
  const labelId = useId();
  const values = [...new Set(mods.flatMap((mod) => mod.places))];
  const shown =
    worksIn === everywhere
      ? mods
      : mods.filter((mod) => mod.places.includes(worksIn));

  return (
    <div className="flex flex-col gap-5">
      {values.length < 2 ? null : (
        <div className="flex flex-wrap items-center gap-3">
          <span id={labelId} className="type-path text-muted">
            Works in
          </span>
          <ToggleButtonGroup
            aria-labelledby={labelId}
            selectionMode="single"
            disallowEmptySelection
            isDetached
            selectedKeys={[worksIn]}
            onSelectionChange={(keys) => {
              const [next] = keys;
              setWorksIn(typeof next === "string" ? next : everywhere);
            }}
            className="flex-wrap justify-start"
          >
            {[everywhere, ...values].map((value) => {
              const count =
                value === everywhere
                  ? mods.length
                  : mods.filter((mod) => mod.places.includes(value)).length;
              return (
                <ToggleButton
                  key={value}
                  id={value}
                  className="choice h-10 gap-2 rounded-full px-4 md:h-10 data-[selected=true]:font-semibold"
                >
                  <span>{value === everywhere ? "All mods" : value}</span>
                  <span aria-hidden="true" className="type-nav opacity-70">
                    {String(count).padStart(2, "0")}
                  </span>
                  <span className="sr-only">
                    , {count} {count === 1 ? "mod" : "mods"}
                  </span>
                </ToggleButton>
              );
            })}
          </ToggleButtonGroup>
        </div>
      )}

      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-3 p-0">
        {shown.map((mod) => (
          <li key={mod.name}>
            <Link
              href={`/mods/${mod.name}`}
              className="flex h-full flex-col gap-2.5 rounded-[22px] bg-surface p-[22px] shadow-field transition-colors hover:bg-surface-secondary"
            >
              {mod.image === null ? null : (
                // Flush with the card's top edge and corners. The title
                // already names the link, so the picture stays decorative
                // here; its alt text is on the mod's own page.
                <Image
                  src={mod.image.url}
                  alt=""
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1200px) 400px, (min-width: 760px) 50vw, 100vw"
                  className="-mx-[22px] -mt-[22px] mb-1 aspect-[3/2] h-auto w-[calc(100%+44px)] max-w-none rounded-t-[22px] object-cover"
                />
              )}
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold tracking-[-0.02em]">
                  {mod.title}
                </span>
                <span
                  aria-hidden="true"
                  className="text-muted inline-flex items-center gap-1"
                >
                  <ArrowRight />
                </span>
              </span>
              <span className="text-[0.9375rem] leading-normal text-muted">
                {mod.summary}
              </span>
              <span className="type-nav flex flex-wrap gap-1.5 pt-0.5 text-xs text-muted">
                {mod.places.map((place) => (
                  <Chip
                    key={place}
                    variant="soft"
                    color={place === "Terminal" ? "accent" : "success"}
                    size="sm"
                  >
                    {place}
                  </Chip>
                ))}
                {mod.shows.map((place) => (
                  <span
                    key={place}
                    className="rounded-full bg-surface-secondary px-2.5 py-1"
                  >
                    {place}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
