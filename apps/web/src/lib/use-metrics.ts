import { useEffect, useState } from "react";
import type { Metrics } from "@/lib/metrics";

// One request per visit, shared by every component that shows a count.
// Undefined while it loads; a failed request gives null, and the counts stay
// hidden.
let request: Promise<Metrics | null> | null = null;

function loadMetrics(): Promise<Metrics | null> {
  request ??= fetch("/api/metrics")
    .then((response) =>
      response.ok ? (response.json() as Promise<Metrics>) : null,
    )
    .catch(() => null);
  return request;
}

export function useMetrics(): Metrics | null | undefined {
  const [metrics, setMetrics] = useState<Metrics | null>();

  useEffect(() => {
    let active = true;
    loadMetrics().then((loaded) => {
      if (active) {
        setMetrics(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return metrics;
}
