"use client";

import { BarChart } from "@heroui-pro/react/bar-chart";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { CopiesTrend, weekOf } from "@/components/copies-trend";
import { repoUrl } from "@/components/repo-stats";
import { PluginSplit, WeekChange } from "@/components/stats-summary";
import {
  copiesByAgent,
  installsByPlugin,
  type Ranked,
  rankSkills,
  type StatsPlugin,
  type StatsSkill,
  totalInstalls,
  weekChange,
} from "@/lib/stats";
import { useMetrics } from "@/lib/use-metrics";

// A star count below this says little, so the figure waits for it.
const minStarsShown = 50;

const card =
  "flex flex-col gap-[18px] rounded-3xl bg-surface p-6 shadow-surface";

const lead = "text-[3.5rem] leading-[0.9] font-bold tracking-[-0.05em]";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// One of the smaller figures under the lead pair, linking to where it comes
// from: a page of the site, or GitHub.
function Figure({
  href,
  value,
  label,
}: {
  href: string;
  value: string;
  label: string;
}) {
  const external = href.startsWith("https://");
  const className = "group inline-flex items-baseline gap-2 py-2.5";
  const body = (
    <>
      <span className="text-xl font-bold tracking-[-0.03em]">{value}</span>
      <span className="type-path text-muted group-hover:text-foreground">
        {label}
      </span>
      {external ? (
        <ArrowUpRight className="self-center text-muted group-hover:text-foreground" />
      ) : null}
    </>
  );
  return (
    <li>
      {external ? (
        <a href={href} className={className}>
          {body}
        </a>
      ) : (
        <Link href={href} className={className}>
          {body}
        </Link>
      )}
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
            fill="var(--chart-1)"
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
  const leadId = useId();
  const loading = metrics === undefined;
  const installs = metrics?.installs ?? {};
  const total = totalInstalls(installs);
  const weekly = metrics?.weekly ?? [];
  const hasTrend = weekly.length >= 2;
  const change = weekChange(weekly);
  const bySkill = rankSkills(skills, installs);
  const byPlugin = installsByPlugin(plugins, skills, installs);
  const byAgent = copiesByAgent(metrics?.copies ?? {});
  const most = bySkill[0]?.count ?? 0;
  const stars = metrics?.repo?.stars ?? null;
  const release = metrics?.repo?.release ?? null;

  return (
    <>
      <section aria-label="Summary" className="flex flex-col gap-3">
        {loading ? (
          <div
            aria-hidden="true"
            className="min-h-[30rem] md:min-h-[13.5rem]"
          />
        ) : null}
        {total === 0 && !hasTrend ? null : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-3 p-0">
            {total === 0 ? null : (
              <li className={card}>
                <p className="m-0 flex flex-col gap-2.5">
                  <span className="type-path text-muted">
                    installs · all time
                  </span>
                  <span className={lead}>{total.toLocaleString("en")}</span>
                </p>
                <div className="mt-auto">
                  <PluginSplit rows={byPlugin} />
                </div>
              </li>
            )}
            {hasTrend ? (
              <li className={card}>
                <p className="m-0 flex flex-col gap-2.5">
                  <span id={leadId} className="type-path text-muted">
                    copied last week · install steps
                  </span>
                  <span className="flex flex-wrap items-center gap-3">
                    <span className={lead}>
                      {(weekly.at(-1)?.copies ?? 0).toLocaleString("en")}
                    </span>
                    {change === null ? null : (
                      <>
                        <WeekChange percent={change} />
                        <span className="text-sm text-muted">
                          on the week before
                        </span>
                      </>
                    )}
                  </span>
                </p>
                <div className="mt-auto flex flex-col gap-2">
                  <CopiesTrend weeks={weekly} compact labelledBy={leadId} />
                  <p
                    aria-hidden="true"
                    className="type-nav m-0 flex justify-between text-muted"
                  >
                    <span>{weekOf(weekly[0].week)}</span>
                    <span>{weekly.length} weeks</span>
                    <span>{weekOf(weekly[weekly.length - 1].week)}</span>
                  </p>
                </div>
              </li>
            ) : null}
          </ul>
        )}
        <ul className="m-0 flex list-none flex-wrap items-baseline gap-x-9 border-t border-border px-2 pt-1 pb-0">
          <Figure href="/" value={pad(skills.length)} label="skills" />
          <Figure href="/plugins" value={pad(plugins.length)} label="plugins" />
          <Figure href="/mods" value={pad(mods)} label="mods" />
          {stars === null || stars < minStarsShown ? null : (
            <Figure
              href={repoUrl}
              value={stars.toLocaleString("en")}
              label="GitHub stars"
            />
          )}
          {release === null ? null : (
            <Figure
              href={`${repoUrl}/releases/tag/${release}`}
              value={release}
              label="latest release"
            />
          )}
        </ul>
      </section>

      {weekly.length < 2 ? null : (
        <section className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-surface">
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
                  <span className="font-semibold tracking-[-0.01em]">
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
        <section className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-surface">
          <h2 className="m-0 text-2xl font-bold tracking-[-0.04em]">
            Installs by plugin.
          </h2>
          {total === 0 ? (
            <Note loading={loading} what="install counts" />
          ) : (
            <RankedBars rows={byPlugin} unit="Installs" />
          )}
        </section>
        <section className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-surface">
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
