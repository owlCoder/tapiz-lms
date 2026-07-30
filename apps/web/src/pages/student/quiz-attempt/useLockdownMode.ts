import { useCallback, useEffect, useRef, useState } from "react";
import { quizService } from "../../../features/knowledge";

type FocusEventKind = "fullscreen-exit" | "visibility-hidden" | "window-blur";

interface PendingEvent {
  kind: FocusEventKind;
  awayMs: number | null;
}

/** How long departures are buffered before one batched request. */
const FLUSH_INTERVAL_MS = 15_000;

/**
 * Ignore departures shorter than this.
 *
 * Switching windows with a keyboard, an autofill popup, and a permission prompt all fire `blur`
 * for a fraction of a second. Recording those would bury the departures that actually mean
 * something under noise, and the count is only useful to an assistant if it is readable.
 */
const MIN_AWAY_MS = 400;

interface LockdownState {
  /** True while the document is genuinely fullscreen. */
  isFullscreen: boolean;
  /** How many departures this hook has observed, for the student's own banner. */
  lossCount: number;
  /** Set after a departure, cleared when the student acknowledges it. */
  showWarning: boolean;
  dismissWarning: () => void;
  /** Requests fullscreen. Must be called from a user gesture or the browser refuses. */
  enterFullscreen: () => Promise<void>;
}

/**
 * Client half of lockdown mode (#41).
 *
 * ── What it does and deliberately does not do ──────────────────────────────────────────────────
 * It records that the student left, tells them it was recorded, and lets them carry on. It never
 * submits, never blocks input, and never ends the attempt. A browser cannot distinguish cheating
 * from an incoming call, an OS notification, or a screen reader taking focus, so anything
 * automatic here would fail hardest for students on cheap phones and assistive tech. The assistant
 * reads the record and decides.
 *
 * ── Why events are batched ────────────────────────────────────────────────────────────────────
 * One request per departure would put a write on the network during an exam, for the whole class
 * at once, against a serverless connection budget (Aiven free tier; pool max 1 per warm instance).
 * Events buffer and flush on an interval, plus once on unmount.
 *
 * ── Why three listeners and not one ───────────────────────────────────────────────────────────
 * They catch genuinely different exits: `fullscreenchange` for pressing Escape, `visibilitychange`
 * for switching tabs or locking the phone, `blur` for moving to another window on the same screen
 * (which fires neither of the other two). The server keeps the kinds separate because they carry
 * different weight.
 */
export function useLockdownMode(enabled: boolean, attemptId: number | null): LockdownState {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lossCount, setLossCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);

  const pendingRef = useRef<PendingEvent[]>([]);
  const awaySinceRef = useRef<number | null>(null);
  // Mirrored into a ref so the flush closure always sends to the current attempt without the
  // listener effect re-subscribing on every render. Written in an effect, not during render: a
  // render can be thrown away under concurrent rendering, and a ref written on a discarded render
  // would point at an attempt the user never actually opened.
  const attemptIdRef = useRef(attemptId);
  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  const flush = useCallback(() => {
    const id = attemptIdRef.current;
    const events = pendingRef.current;
    if (id === null || events.length === 0) return;
    pendingRef.current = [];
    // Fire-and-forget by design: a lost report must never surface as an error during an exam, and
    // there is nothing the student could do about it. The count is advisory, not an audit log.
    void quizService.recordFocusEvents(id, events).catch(() => {});
  }, []);

  const recordDeparture = useCallback((kind: FocusEventKind) => {
    // Only the FIRST signal of a departure starts the clock: leaving fullscreen by switching apps
    // fires several of these in a row, and they describe one absence, not three.
    if (awaySinceRef.current !== null) return;
    awaySinceRef.current = Date.now();
    pendingRef.current.push({ kind, awayMs: null });
    setLossCount((n) => n + 1);
    setShowWarning(true);
  }, []);

  const recordReturn = useCallback(() => {
    const since = awaySinceRef.current;
    if (since === null) return;
    awaySinceRef.current = null;

    const awayMs = Date.now() - since;
    const last = pendingRef.current[pendingRef.current.length - 1];
    if (!last || last.awayMs !== null) return;

    if (awayMs < MIN_AWAY_MS) {
      // Too short to mean anything — retract it rather than logging noise.
      pendingRef.current.pop();
      setLossCount((n) => Math.max(0, n - 1));
      setShowWarning(false);
      return;
    }
    last.awayMs = awayMs;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onFullscreenChange = () => {
      const active = document.fullscreenElement !== null;
      setIsFullscreen(active);
      if (active) recordReturn();
      else recordDeparture("fullscreen-exit");
    };
    const onVisibilityChange = () => {
      if (document.hidden) recordDeparture("visibility-hidden");
      else recordReturn();
    };
    const onBlur = () => recordDeparture("window-blur");
    const onFocus = () => recordReturn();

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    const timer = setInterval(flush, FLUSH_INTERVAL_MS);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
      // Close the open departure so a student who submits from another tab is not recorded as
      // having never come back, then send whatever is still buffered.
      recordReturn();
      flush();
    };
  }, [enabled, flush, recordDeparture, recordReturn]);

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Refused (no user gesture, iOS Safari, kiosk policy). The attempt continues without
      // fullscreen — the departure listeners still work, so the feature degrades rather than
      // locking the student out of an exam their browser simply cannot present this way.
    }
  }, []);

  const dismissWarning = useCallback(() => setShowWarning(false), []);

  return { isFullscreen, lossCount, showWarning, dismissWarning, enterFullscreen };
}
