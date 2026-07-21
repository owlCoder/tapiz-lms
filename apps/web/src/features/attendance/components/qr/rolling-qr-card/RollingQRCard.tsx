import { memo, useRef, useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { sessionService } from "@tapizlabs/sdk/attendance";
import { QRImagePanel } from "./QRImagePanel";
import { RollingQRActions } from "./RollingQRActions";
import { RollingQRHeader } from "./RollingQRHeader";
import { RollingTokenStrip } from "./RollingTokenStrip";
import { PREFETCH_MS, ROLL_INTERVAL_MS } from "./constants";
import type { RollingQRCardProps } from "./types";

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  onRotated,
  onInvalidated,
}: RollingQRCardProps) {
  const { t } = useTranslation("attendance");
  // Freeze the initial value - we never want prop changes (e.g. from React Query
  // refetch) to reset the countdown. All updates flow through `rotate()` instead.
  const initialRef = useRef(initial);
  // subjectId and sessionType kept in Props for callers - rotation now uses sessionId directly
  const [current, setCurrent] = useState(initialRef.current);
  const [rotating, setRotating] = useState(false);
  const [invalidating, setInvalidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute initial expired state synchronously so first render is correct
  const initialExpired = Date.now() >= new Date(initialRef.current.expiresAt).getTime();
  const [isExpired, setIsExpired] = useState(initialExpired);

  // DOM refs
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const headerTimerRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rollCounterRef = useRef<HTMLSpanElement>(null);
  const rollProgressRef = useRef<HTMLDivElement>(null);

  // Rolling timer refs
  const rollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRotationTimeRef = useRef<number>(Date.now() + ROLL_INTERVAL_MS);
  const rotatingRef = useRef(false);
  rotatingRef.current = rotating;

  // isExpired as a ref so interval callbacks always see the latest value
  const isExpiredRef = useRef(initialExpired);
  isExpiredRef.current = isExpired;

  // Session expiry is fixed at creation time - frozen in refs, never updated.
  // Neither token rotation nor React Query refetch may change these values.
  const expiryTimeRef = useRef<number>(new Date(initialRef.current.expiresAt).getTime());
  const totalSecondsRef = useRef<number>(initialRef.current.expiresInSeconds);

  // -- rotate token ------------------------------------------------------------
  const rotate = useCallback(async () => {
    // Guard: never rotate if session has already expired
    if (isExpiredRef.current || rotatingRef.current) return;
    setRotating(true);
    setError(null);
    try {
      // Use the dedicated rotate endpoint - it changes only the QR token,
      // never the session expiresAt, so the countdown is unaffected.
      const res = await sessionService.rotate(current.sessionId);
      // After the async call, re-check expiry - session may have expired while waiting
      if (isExpiredRef.current) return;
      // Only update the QR image - session expiry stays frozen at creation time
      setCurrent((prev) => ({ ...prev, qrDataUrl: res.data.qrDataUrl }));
      onRotated?.(res.data);
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } catch {
      setError(t("qrCard.rotateError"));
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } finally {
      setRotating(false);
    }
  }, [current.sessionId, onRotated, t]);

  // -- invalidate session -----------------------------------------------------
  const handleInvalidate = useCallback(async () => {
    if (invalidating) return;
    setInvalidating(true);
    setError(null);
    try {
      await sessionService.invalidate(current.sessionId);
      onInvalidated?.(current.sessionId);
    } catch {
      setError(t("qrCard.revokeError"));
      setInvalidating(false);
    }
  }, [current.sessionId, invalidating, onInvalidated, t]);

  // -- session expiry countdown -----------------------------------------------
  useEffect(() => {
    // If already expired on mount, just set visual state and bail
    if (isExpiredRef.current) {
      if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
      if (timerDisplayRef.current) timerDisplayRef.current.textContent = "0:00";
      if (progressBarRef.current) progressBarRef.current.style.width = "0%";
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryTimeRef.current - Date.now()) / 1000));
      const expired = remaining <= 0;

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className = `font-mono font-semibold`;
      }
      if (headerTimerRef.current) {
        headerTimerRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        headerTimerRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-signal-400" : "text-good"}`;
      }
      if (progressBarRef.current) {
        const total = totalSecondsRef.current;
        const percent = total > 0 ? (remaining / total) * 100 : 0;
        progressBarRef.current.style.width = `${percent}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "var(--color-signal-400)" : "var(--color-primary-300)";
      }

      if (expired) {
        // Mark expired first - this stops rotate() from running even if rolling
        // interval fires at the same tick
        isExpiredRef.current = true;
        setIsExpired(true);

        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
        if (rollCounterRef.current) rollCounterRef.current.textContent = "0s";
        if (rollProgressRef.current) rollProgressRef.current.style.width = "0%";

        // Stop rolling interval immediately
        if (rollingIntervalRef.current) {
          clearInterval(rollingIntervalRef.current);
          rollingIntervalRef.current = null;
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // -- rolling token UI + auto-rotate (with 5 s prefetch) -------------------
  const rotateRef = useRef(rotate);
  rotateRef.current = rotate;

  useEffect(() => {
    // Don't even start rolling if already expired
    if (isExpiredRef.current) return;

    const updateRollingUI = () => {
      if (isExpiredRef.current) {
        if (rollingIntervalRef.current) {
          clearInterval(rollingIntervalRef.current);
          rollingIntervalRef.current = null;
        }
        return;
      }
      const now = Date.now();
      const remainingMs = Math.max(0, nextRotationTimeRef.current - now);
      const remainingSec = Math.ceil(remainingMs / 1000);
      if (rollCounterRef.current) rollCounterRef.current.textContent = `${remainingSec}s`;
      if (rollProgressRef.current) {
        const percent = (remainingMs / ROLL_INTERVAL_MS) * 100;
        rollProgressRef.current.style.width = `${Math.max(0, percent)}%`;
      }
      // Prefetch: start rotating 5 s before the scheduled time so the new
      // QR is ready exactly when the countdown hits zero.
      if (remainingMs <= PREFETCH_MS && !rotatingRef.current) rotateRef.current();
    };

    updateRollingUI();
    rollingIntervalRef.current = setInterval(updateRollingUI, 1000);
    return () => {
      if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
    };
  }, []);

  // NOTE: We intentionally do NOT reset nextRotationTimeRef when initial prop changes.
  // React Query's refetchInterval will push new initial props but the countdown
  // must keep running uninterrupted - only rotate() advances it.

  // -----------------------------------------------------------------------------
  return (
    <div className="relative bg-ink-100 rounded-2xl shadow-xl border border-border overflow-hidden transition-all duration-300 hover:shadow-2xl">
      {/* Status ribbon (expired) */}
      {isExpired && (
        <div className="absolute top-0 left-0 right-0 bg-warn/80 text-white text-xs font-semibold py-1 text-center z-20">
          {t("qrCard.sessionExpired")}
        </div>
      )}

      <div className={`p-5 space-y-4 ${!isExpired ? "" : "mt-4"}`}>
        {/* Header: Session info + timer */}
        <RollingQRHeader
          sessionNumberLabel={t("qrCard.sessionNumber", { number: current.sessionNumber })}
          sessionType={current.sessionType}
          fallbackLabel={t("qrCard.sessionFallback")}
          headerTimerRef={headerTimerRef}
        />

        {/* QR Code container */}
        <QRImagePanel qrDataUrl={current.qrDataUrl} rotating={rotating} wrapperRef={wrapperRef} />

        {/* Rolling token strip */}
        <RollingTokenStrip
          counterRef={rollCounterRef}
          progressRef={rollProgressRef}
          label={t("qrCard.refreshesIn")}
          tagline={t("qrCard.tokenTagline")}
        />

        {/* Action buttons */}
        <RollingQRActions
          error={error}
          invalidating={invalidating}
          isExpired={isExpired}
          rotating={rotating}
          revokeLabel={t("qrCard.revokeBtn")}
          revokeLabelShort={t("qrCard.revokeBtnShort")}
          rotateLabel={t("qrCard.rotateBtn")}
          rotateLabelShort={t("qrCard.rotateBtnShort")}
          rotateTitle={t("qrCard.rotateTitle")}
          onInvalidate={handleInvalidate}
          onRotate={rotate}
        />
      </div>
    </div>
  );
});

