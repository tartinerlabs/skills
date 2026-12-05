"use client";

import { BarChart } from "@heroui-pro/react/bar-chart";
import Link from "next/link";
import { useId } from "react";
import { CopiesTrend } from "@/components/copies-trend";
import {
  copiesByAgent,
  installsByPlugin,
  type Ranked,
  rankSkills,
  type StatsPlugin,
  type StatsSkill,
  totalInstalls,
} from "@/lib/stats";
import { useMetrics } from "@/lib/use-metrics";

// A star count below this says little, so the tile waits for it.
const minStarsShown = 50;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <li className="flex flex-col gap-2 rounded-[22px] bg-surface p-5 shadow-field">
      <span className="text-[2rem] leading-none font-bold tracking-[-0.05em]">
        {value}
      </span>
      <span className="type-path text-muted">{label}</span>
    </li>
  );
}

function Note({ loading, what }: { loading: boolean; what: string }) {
  return (
    <p className="m-0 text-muted">
      {loading
        ? `Loading the ${what}…`
        : `The ${what} aren't available right now.`}
    </p>
  );
}

// A horizontal bar per row, biggest first, each with its number at the end.
function RankedBars({ rows, unit }: { rows: Ranked[]; unit: string }) {
  return (
    <>
      <div aria-hidden="true">
        <BarChart
          data={rows}
          layout="vertical"
          height={rows.length * 34 + 8}
          margin={{ top: 0, right: 56, bottom: 0, left: 0 }}
        >
          <BarChart.XAxis type="number" hide />
          <BarChart.YAxis type="category" dataKey="label" width={104} />
          <BarChart.Tooltip
            content={
              <BarChart.TooltipContent
                valueFormatter={(count) => Number(count).toLocaleString("en")}
              />
            }
          />
          <BarChart.Bar
            dataKey="count"
            name={unit}
            fill="var(--foreground)"
            radius={[0, 4, 4, 0]}
            barSize={14}
            isAnimationActive={false}
            label={{
              position: "right",
              fill: "var(--foreground)",
              fontSize: 12,
              formatter: (count: unknown) => Number(count).toLocaleString("en"),
            }}
          />
        </BarChart>
      </div>
      <ol className="sr-only">
        {rows.map((row) => (
          <li key={row.name}>
            {row.label}: {row.count.toLocaleString("en")} {unit.toLowerCase()}
          </li>
        ))}
      </ol>
    </>
  );
}

// The stats page below its heading. The counts load in the browser from
// /api/metrics; what the repository itself knows (how many skills, plugins
// and mods) shows straight away.
export function Stats({
  skills,
  plugins,
  mods,
}: {
  skills: StatsSkill[];
  plugins: StatsPlugin[];
  mods: number;
}) {
  const metrics = useMetrics();
  const trendId = useId();
  const loading = metrics === undefined;
  const installs = metrics?.installs ?? {};
  const total = totalInstalls(installs);
  const weekly = metrics?.weekly ?? [];
  const bySkill = rankSkills(skills, installs);
  const byPlugin = installsByPlugin(plugins, skills, installs);
  const byAgent = copiesByAgent(metrics?.copies ?? {});
  const most = bySkill[0]?.count ?? 0;
  const stars = metrics?.repo?.stars ?? null;
  const release = metrics?.repo?.release ?? null;

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {total === 0 ? null : (
          <Tile value={total.toLocaleString("en")} label="installs" />
        )}
        <Tile value={String(skills.length)} label="skills" />
        <Tile value={String(plugins.length)} label="plugins" />
        <Tile value={String(mods)} label="mods" />
        {stars === null || stars < minStarsShown ? null : (
          <Tile value={stars.toLocaleString("en")} label="GitHub stars" />
        )}
        {release === null ? null : (
          <Tile value={release} label="latest release" />
        )}
      </ul>

      {weekly.length < 2 ? null : (
        <section className="flex flex-col gap-5 rounded-[22px] bg-surface p-6 shadow-field">
          <h2 id={trendId} className="type-heading m-0">
            Copies per week.{" "}
            <span className="text-muted">
              Install steps, last {weekly.length} weeks.
            </span>
          </h2>
          <CopiesTrend weeks={weekly} labelledBy={trendId} />
        </section>
      )}

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <code className="type-path text-muted">
            /stats · skills · {pad(skills.length)}
          </code>
          <h2 className="type-heading m-0">
            Most installed. <span className="text-muted">From skills.sh.</span>
          </h2>
        </div>
        {total === 0 ? (
          <Note loading={loading} what="install counts" />
        ) : (
          <ol className="m-0 flex list-none flex-col border-b border-border p-0">
            {bySkill.map((row, index) => (
              <li key={row.name}>
                <Link
                  href={`/skills/${row.name}`}
                  className="grid grid-cols-[28px_minmax(0,1fr)_64px] items-center gap-4 border-t border-border px-2 py-3 transition-colors hover:bg-surface-secondary md:grid-cols-[28px_240px_minmax(0,1fr)_64px]"
                >
                  <span aria-hidden="true" className="type-path text-muted">
                    {pad(index + 1)}
                  </span>
                  <span className="truncate font-semibold tracking-[-0.01em]">
                    {row.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden h-2 rounded-full bg-default md:block"
                  >
                    <span
                      className="block h-2 rounded-full bg-foreground"
                      style={{ width: `${(row.count / most) * 100}%` }}
                    />
                  </span>
                  <span className="type-path text-right">
                    {row.count.toLocaleString("en")}
                    <span className="sr-only"> installs</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="flex flex-col gap-5 rounded-[22px] bg-surface p-6 shadow-field">
          <h2 className="m-0 text-2xl font-bold tracking-[-0.04em]">
            Installs by plugin.
          </h2>
          {total === 0 ? (
            <Note loading={loading} what="install counts" />
          ) : (
            <RankedBars rows={byPlugin} unit="Installs" />
          )}
        </section>
        <section className="flex flex-col gap-5 rounded-[22px] bg-surface p-6 shadow-field">
          <h2 className="m-0 text-2xl font-bold tracking-[-0.04em]">
            Copied for. <span className="text-muted">By agent.</span>
          </h2>
          {byAgent[0]?.count ? (
            <RankedBars rows={byAgent} unit="Copies" />
          ) : (
            <Note loading={loading} what="copy counts" />
          )}
        </section>
      </div>
    </>
  );
}
