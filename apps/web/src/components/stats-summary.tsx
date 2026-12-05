"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useId } from "react";
import {
  copiesByAgent,
  type Ranked,
  rankSkills,
  type StatsSkill,
  totalInstalls,
} from "@/lib/stats";
import { useMetrics } from "@/lib/use-metrics";

// The strip's height with its cards in one row: taller on phones, where the
// labels wrap.
const height = "min-h-[10.5625rem] md:min-h-[9.3125rem]";

// The chart library loads only once there is a trend to draw.
const CopiesTrend = dynamic(
  () => import("@/components/copies-trend").then((mod) => mod.CopiesTrend),
  { ssr: false, loading: () => <div className="h-16" /> },
);

// A number with its label and, from md up, a small chart beside it. Phones
// get the numbers alone, so the skills list still starts near the top, unless
// there is one card: it spans the row, so its chart fits.
function Card({
  value,
  label,
  children,
}: {
  value: string;
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li className="group flex flex-1 items-center gap-5 rounded-3xl bg-surface p-5 shadow-surface">
      <p className="m-0 flex flex-col gap-1">
        <span className="text-[1.75rem] leading-none font-bold tracking-[-0.05em]">
          {value}
        </span>
        <span className="type-path text-muted">{label}</span>
      </p>
      <div className="hidden min-w-0 flex-1 group-only:block md:block">
        {children}
      </div>
    </li>
  );
}

// The top three as bars, without numbers: the stats page has those.
function TopThree({ rows }: { rows: Ranked[] }) {
  const most = rows[0]?.count ?? 0;
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.slice(0, 3).map((row) => (
        <li
          key={row.name}
          className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-2 text-[0.8125rem] md:grid-cols-2"
        >
          <span className="md:truncate">{row.label}</span>
          <span aria-hidden="true" className="block h-2">
            <span
              className="block h-2 rounded-r bg-foreground"
              style={{ width: `${most === 0 ? 0 : (row.count / most) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}

// The home page's glance at the stats page, in a strip under the heading: up
// to three cards, each a number beside a small chart. A card shows only when
// its counts loaded. The strip keeps its height while they load, so the
// skills list doesn't jump, and goes away when none did.
export function StatsSummary({ skills }: { skills: StatsSkill[] }) {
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
  const byAgent = copiesByAgent(metrics.copies);
  const agents = byAgent.filter((row) => row.count > 0);
  const hasTrend = weekly.length >= 2;
  if (total === 0 && !hasTrend && agents.length === 0) {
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
      <ul className="m-0 flex flex-1 list-none gap-3 p-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
        {total === 0 ? null : (
          <Card value={total.toLocaleString("en")} label="installs">
            <TopThree rows={rankSkills(skills, metrics.installs)} />
          </Card>
        )}
        {hasTrend ? (
          <Card
            value={lastWeek.toLocaleString("en")}
            label={<span id={trendId}>copied last week</span>}
          >
            <CopiesTrend weeks={weekly} compact labelledBy={trendId} />
          </Card>
        ) : null}
        {agents.length === 0 ? null : (
          <Card value={String(agents.length)} label="agents copied for">
            <TopThree rows={byAgent} />
          </Card>
        )}
      </ul>
    </section>
  );
}
