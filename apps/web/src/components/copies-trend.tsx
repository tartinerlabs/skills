"use client";

import { AreaChart } from "@heroui-pro/react/area-chart";
import type { WeekCopies } from "@/lib/metrics";

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function weekOf(week: number | string): string {
  return day.format(new Date(`${week}T00:00:00Z`));
}

// Install steps copied per week. `compact` is the home page's teaser: the
// line alone, with no axes or tooltip.
export function CopiesTrend({
  weeks,
  compact = false,
  labelledBy,
}: {
  weeks: WeekCopies[];
  compact?: boolean;
  labelledBy: string;
}) {
  const area = (
    <AreaChart.Area
      dataKey="copies"
      name="Copies"
      type="monotone"
      stroke="var(--chart-1)"
      strokeWidth={2}
      fill="var(--chart-1)"
      fillOpacity={0.08}
      isAnimationActive={false}
    />
  );
  return (
    <>
      <div aria-hidden="true">
        {compact ? (
          <AreaChart
            data={weeks}
            height={64}
            margin={{ top: 4, right: 2, bottom: 2, left: 2 }}
          >
            {area}
          </AreaChart>
        ) : (
          <AreaChart data={weeks} height={260}>
            <AreaChart.Grid vertical={false} />
            <AreaChart.XAxis
              dataKey="week"
              tickFormatter={weekOf}
              tickMargin={8}
              minTickGap={32}
            />
            <AreaChart.YAxis allowDecimals={false} width={36} />
            <AreaChart.Tooltip
              content={
                <AreaChart.TooltipContent
                  labelFormatter={(week) => `Week of ${weekOf(week)}`}
                  valueFormatter={(copies) =>
                    Number(copies).toLocaleString("en")
                  }
                />
              }
            />
            {area}
          </AreaChart>
        )}
      </div>
      <ol aria-labelledby={labelledBy} className="sr-only">
        {weeks.map(({ week, copies }) => (
          <li key={week}>
            Week of {weekOf(week)}: {copies.toLocaleString("en")} copies
          </li>
        ))}
      </ol>
    </>
  );
}
