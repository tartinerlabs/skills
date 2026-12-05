"use client";

import { minInstallsShown } from "@/lib/directory";
import { useMetrics } from "@/lib/use-metrics";

// The skill's install count from skills.sh, once it loads and only when it is
// big enough to help anyone choose.
export function InstallCount({ skill }: { skill: string }) {
  const installs = useMetrics()?.installs[skill] ?? 0;
  if (installs < minInstallsShown) {
    return null;
  }
  return (
    <li className="rounded-full bg-surface px-3.5 py-2">
      {installs.toLocaleString("en")} installs
    </li>
  );
}
