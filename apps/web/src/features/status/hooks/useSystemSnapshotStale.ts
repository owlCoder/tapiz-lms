import { useEffect, useState } from "react";
import type { SystemHealthStatusData } from "../models/SystemStatus";

const STALE_CLOCK_INTERVAL_MS = 30_000;

export function useSystemSnapshotStale(snapshot: SystemHealthStatusData | undefined): boolean {
  const [stale, setStale] = useState(false);
  const checkedAt = snapshot?.checkedAt;
  const staleAfterSeconds = snapshot?.staleAfterSeconds;

  useEffect(() => {
    const update = () => {
      const checkedAtMs = checkedAt ? Date.parse(checkedAt) : Number.NaN;
      setStale(Boolean(
        Number.isFinite(checkedAtMs)
        && staleAfterSeconds !== undefined
        && checkedAtMs + staleAfterSeconds * 1000 < Date.now()
      ));
    };

    // Keep render pure and still refresh promptly when a new snapshot replaces
    // an older stale one. The interval also flips a mounted snapshot at expiry.
    const initialTimer = window.setTimeout(update, 0);
    const interval = window.setInterval(update, STALE_CLOCK_INTERVAL_MS);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [checkedAt, staleAfterSeconds]);

  return stale;
}
