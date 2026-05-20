import { memo, useRef, useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../../../shared/models/QRGenerateResponse";
import type { SessionType } from "../../../../shared/models/Session";
import { Ban, Shield, ArrowRight } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Spinner } from "../../../../shared/components/ui/feedback/Spinner";

const ROLL_INTERVAL_MS = 30_000;  // rotate token every 30 s
const PREFETCH_MS = 3_000;  // start preparing new token 3 s before rotation

interface Props {
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
  onRotated?: (next: QRGenerateResponse) => void;
  onInvalidated?: (sessionId: number) => void;
}

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  onRotated,
  onInvalidated,
}: Props) {
  const { t } = useTranslation("attendance");
  // Freeze the initial value — we never want prop changes (e.g. from React Query
  // refetch) to reset the countdown. All updates flow through `rotate()` instead.
  const initialRef = useRef(initial);
  // subjectId and sessionType kept in Props for callers — rotation now uses sessionId directly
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

  // Session expiry is fixed at creation time — frozen in refs, never updated.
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
      // Use the dedicated rotate endpoint — it changes only the QR token,
      // never the session expiresAt, so the countdown is unaffected.
      const res = await sessionService.rotate(current.sessionId);
      // After the async call, re-check expiry — session may have expired while waiting
      if (isExpiredRef.current) return;
      // Only update the QR image — session expiry stays frozen at creation time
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
        headerTimerRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-500" : "text-emerald-600"}`;
      }
      if (progressBarRef.current) {
        const total = totalSecondsRef.current;
        const percent = total > 0 ? (remaining / total) * 100 : 0;
        progressBarRef.current.style.width = `${percent}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }

      if (expired) {
        // Mark expired first — this stops rotate() from running even if rolling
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
  // must keep running uninterrupted — only rotate() advances it.

  // -----------------------------------------------------------------------------
  return (
    <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:shadow-2xl">
      {/* Status ribbon (expired) */}
      {isExpired && (
        <div className="absolute top-0 left-0 right-0 bg-red-600/80 text-white text-xs font-semibold py-1 text-center z-20">
          {t("qrCard.sessionExpired")}
        </div>
      )}

      <div className={`p-5 space-y-4 ${!isExpired ? "" : "mt-4"}`}>
        {/* Header: Session info + timer */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-gray-900">
              {t("qrCard.sessionNumber", { number: current.sessionNumber })}
            </h3>
            <p className="text-xs text-primary-500 -mt-0.5 font-mono">{current.sessionType ?? t("qrCard.sessionFallback")}
            </p>
          </div>
          <div className="text-right px-3 py-1.5">
            <p ref={headerTimerRef} className="text-2xl font-bold font-mono text-primary-600" />
          </div>
        </div>

        {/* QR Code container */}
        <div ref={wrapperRef} className="relative flex justify-center">
          {rotating && (
            <div className="absolute inset-0 flex items-center justify-center z-10 backdrop-blur-sm">
              <Spinner size="w-8 h-8" color="text-primary-500"/>
            </div>
          )}
          <div className="relative p-2 bg-white shadow-md">
            <img
              src={current.qrDataUrl}
              alt="QR kod"
              className={`w-56 h-56 sm:w-64 sm:h-64 mx-auto transition-opacity duration-300 ${rotating ? "opacity-30" : "opacity-100"}`}
            />
          </div>
        </div>

        {/* Rolling token strip */}
        <div className="space-y-1">
          <div className="flex justify-between items-center font-mono text-xs text-gray-400">
            <span>{t("qrCard.refreshesIn")}</span>
            <span ref={rollCounterRef} className="text-primary-500 font-bold">15s</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
            <div
              ref={rollProgressRef}
              className="h-full rounded-full bg-primary-400 transition-all duration-1000"
              style={{ width: "100%" }}
            />
          </div>
          <p className="text-center font-mono text-[10px] text-gray-400 pt-0.5">
            {t("qrCard.tokenTagline")}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-row gap-3 pt-2">
          <Button
            onClick={handleInvalidate}
            disabled={invalidating || isExpired}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
               border border-red-300 text-red-600 bg-white hover:bg-red-50 hover:border-red-400
               disabled:opacity-40 disabled:cursor-not-allowed"
            loading={invalidating}
            icon={<Ban size={16} />}
          >
            <span className="hidden md:block">{t("qrCard.revokeBtn")}</span>
            <span className="md:hidden">Invalidacija&nbsp;koda</span>
          </Button>
          <Button
            onClick={rotate}
            disabled={rotating || isExpired}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
               border border-gray-300 text-gray-700 bg-gray-50 hover:bg-gray-100 hover:border-gray-400
               disabled:opacity-40 disabled:cursor-not-allowed"
            title={t("qrCard.rotateTitle")}
            loading={rotating}
            icon={<ArrowRight size={16} />}
          >
            <span className="hidden md:block">{t("qrCard.rotateBtn")}</span>
            <span className="md:hidden">Rotacija&nbsp;koda</span>
          </Button>
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
            <Shield size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
});
