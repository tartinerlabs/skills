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
                  className="choice gap-2 data-[selected=true]:font-semibold"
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
              className={`flex h-full flex-col gap-3 rounded-3xl bg-surface p-6 shadow-surface transition-colors hover:bg-surface-secondary${
                mod.image === null
                  ? ""
                  : " max-sm:grid max-sm:grid-cols-[96px_minmax(0,1fr)] max-sm:items-start max-sm:gap-x-4"
              }`}
            >
              {mod.image === null ? null : (
                // From sm up, flush with the card's top edge and corners;
                // below it, a thumbnail beside the text so twelve cards stay
                // short. The title already names the link, so the picture
                // stays decorative here; its alt text is on the mod's own
                // page.
                <Image
                  src={mod.image.url}
                  alt=""
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1200px) 400px, (min-width: 760px) 50vw, (min-width: 640px) 100vw, 96px"
                  className="aspect-[3/2] h-auto object-cover max-sm:row-span-3 max-sm:w-full max-sm:rounded-xl sm:-mx-6 sm:-mt-6 sm:mb-1 sm:w-[calc(100%+48px)] sm:max-w-none sm:rounded-t-3xl"
                />
              )}
              <span className="flex items-baseline justify-between gap-3 max-sm:col-start-2">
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
              <span className="text-[0.9375rem] leading-normal text-muted max-sm:col-start-2">
                {mod.summary}
              </span>
              <span className="type-nav flex flex-wrap gap-2 text-xs text-muted max-sm:col-start-2">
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
                    className="rounded-full bg-surface-secondary px-3 py-1"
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
