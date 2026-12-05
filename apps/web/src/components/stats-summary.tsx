"use client";

import { TrendChip } from "@heroui-pro/react/trend-chip";
import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useId } from "react";
import {
  installsByPlugin,
  type Ranked,
  type StatsPlugin,
  type StatsSkill,
  totalInstalls,
  weekChange,
} from "@/lib/stats";
import { useMetrics } from "@/lib/use-metrics";

// The strip's height with its cards in one row.
const height = "min-h-[9.3125rem]";

// The chart library loads only once there is a trend to draw.
const CopiesTrend = dynamic(
  () => import("@/components/copies-trend").then((mod) => mod.CopiesTrend),
  { ssr: false, loading: () => <div className="h-16" /> },
);

// One shade of ink per plugin, biggest first; any plugin past the fifth
// shares the lightest.
const shades = [
  "opacity-100",
  "opacity-70",
  "opacity-50",
  "opacity-35",
  "opacity-20",
];

function shade(index: number): string {
  return shades[Math.min(index, shades.length - 1)];
}

// The installs as one bar split by plugin, with each plugin's share of the
// total under it. `limit` keeps the key to the biggest few.
export function PluginSplit({
  rows,
  limit = rows.length,
}: {
  rows: Ranked[];
  limit?: number;
}) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex h-2.5 gap-0.5">
        {rows.map((row, index) =>
          row.count === 0 ? null : (
            <span
              key={row.name}
              className={`rounded-[3px] bg-foreground ${shade(index)}`}
              style={{ flex: `${row.count} 1 0` }}
            />
          ),
        )}
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-[0.8125rem] text-muted">
        {rows.slice(0, limit).map((row, index) => (
          <li
            key={row.name}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-xs bg-foreground ${shade(index)}`}
            />
            {row.label}{" "}
            <span className="text-foreground">
              {total === 0 ? 0 : Math.round((row.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Last week's copies against the week before: the arrow and colour follow
// the direction, and the direction is also said in words.
export function WeekChange({ percent }: { percent: number }) {
  const trend = percent > 0 ? "up" : percent < 0 ? "down" : "neutral";
  return (
    <TrendChip trend={trend}>
      {trend === "neutral" ? null : <span className="sr-only">{trend} </span>}
      {Math.abs(percent)}%
    </TrendChip>
  );
}

// A number with its label and, from md up, a small chart beside it. Phones
// get the numbers alone, so the skills list still starts near the top, unless
// there is one card: it spans the row, so its chart fits.
function Card({
  value,
  label,
  aside,
  children,
}: {
  value: string;
  label: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li className="group flex items-center gap-7 rounded-3xl bg-surface p-5 shadow-surface">
      <p className="m-0 flex flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[1.75rem] leading-none font-bold tracking-[-0.05em]">
            {value}
          </span>
          {aside}
        </span>
        <span className="type-path text-muted">{label}</span>
      </p>
      <div className="hidden min-w-0 flex-1 group-only:block md:block">
        {children}
      </div>
    </li>
  );
}

// The home page's glance at the stats page, in a strip under the heading: the
// stats page's two lead figures, smaller. A card shows only when its counts
// loaded. The strip keeps its height while they load, so the skills list
// doesn't jump, and goes away when none did.
export function StatsSummary({
  skills,
  plugins,
}: {
  skills: StatsSkill[];
  plugins: StatsPlugin[];
}) {
  const metrics = useMetrics();
  const trendId = useId();
  if (metrics === undefined) {
    return <div aria-hidden="true" className={height} />;
  }
  if (metrics === null) {
    return null;
  }
  const total = totalInstalls(metrics.installs);
  const weekly = metrics.weekly;
  const lastWeek = weekly.at(-1)?.copies ?? 0;
  const change = weekChange(weekly);
  const hasTrend = weekly.length >= 2;
  if (total === 0 && !hasTrend) {
    return null;
  }

  return (
    <section aria-label="Stats" className={`flex flex-col gap-3 ${height}`}>
      <div className="flex items-center justify-between gap-3">
        <code className="type-path text-muted">/stats · who installs what</code>
        <Link
          href="/stats"
          className="link-mark type-cta inline-flex items-center gap-1"
        >
          All stats <ArrowRight />
        </Link>
      </div>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3 p-0">
        {total === 0 ? null : (
          <Card value={total.toLocaleString("en")} label="installs">
            <PluginSplit
              rows={installsByPlugin(plugins, skills, metrics.installs)}
              limit={3}
            />
          </Card>
        )}
        {hasTrend ? (
          <Card
            value={lastWeek.toLocaleString("en")}
            label={<span id={trendId}>copied last week</span>}
            aside={
              change === null ? null : (
                <>
                  <WeekChange percent={change} />
                  <span className="sr-only"> on the week before</span>
                </>
              )
            }
          >
            <CopiesTrend weeks={weekly} compact labelledBy={trendId} />
          </Card>
        ) : null}
      </ul>
    </section>
  );
}
