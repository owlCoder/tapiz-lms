// Auto-creates a version snapshot of the sheet after changes,
// grouping all edits within a 5-minute window into one version.
import { useRef, useCallback, useEffect } from "react";
import { SheetFull } from "../../../shared/models/SheetFull";
import { sheetVersionService } from "@tapizlabs/sdk/score-sheets";

const DEBOUNCE_MS = 5 * 60 * 1000; // 5 minutes

function buildAutoLabel(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `Auto ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function useAutoVersion(sheetId: number | null) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Latest snapshot queued - we always save the most recent state
  const pendingSnapshotRef = useRef<SheetFull | null>(null);

  const scheduleVersion = useCallback(
    (snapshot: SheetFull) => {
      if (!sheetId) return;
      pendingSnapshotRef.current = snapshot;

      // If a timer is already running, just update the snapshot and let it fire
      if (timerRef.current !== null) return;

      timerRef.current = setTimeout(async () => {
        timerRef.current = null;
        const snap = pendingSnapshotRef.current;
        pendingSnapshotRef.current = null;
        if (!snap) return;
        try {
          await sheetVersionService.save(sheetId, buildAutoLabel(), snap);
        } catch {
          // Silently ignore - auto-versioning is best-effort
        }
      }, DEBOUNCE_MS);
    },
    [sheetId],
  );

  // Without this, the pending timer outlives the component: it would fire minutes after the user
  // left the scoresheet, and — because it closes over `sheetId` while `pendingSnapshotRef` is
  // overwritten by whichever sheet was edited last — could save one sheet's rows as a version of
  // another. Dropping the snapshot on unmount/sheet change is safe: auto-versioning is best-effort
  // and the underlying rows are already persisted by their own save path.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingSnapshotRef.current = null;
    };
  }, [sheetId]);

  return { scheduleVersion };
}
