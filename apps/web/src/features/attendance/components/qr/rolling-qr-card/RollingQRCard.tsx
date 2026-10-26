import { memo, useRef, useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { sessionService } from "@tapizlabs/sdk/attendance";
import { Badge, ConfirmDialog, QrCode } from "@tapizlabs/ui";
import { QRImagePanel } from "./QRImagePanel";
import { RollingQRActions } from "./RollingQRActions";
import { RollingQRHeader } from "./RollingQRHeader";
import { RollingTokenStrip } from "./RollingTokenStrip";
import { DEFAULT_ROLL_INTERVAL_MS } from "./constants";
import type { RollingQRCardProps } from "./types";

/** m:ss under an hour, h:mm:ss above it (minutes alone turned a long session into "413100:38"). */
function formatCountdown(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  onRotated,
  onInvalidated,
}: RollingQRCardProps) {
  const { t } = useTranslation("attendance");
  // Session expiry and cadence stay fixed, while polling must update the image when
  // another projector rotates this same session.
  const initialRef = useRef(initial);
  // subjectId and sessionType kept in Props for callers - rotation now uses sessionId directly
  const [rotation, setRotation] = useState({ source: initial.qrDataUrl, qrDataUrl: initial.qrDataUrl });
  const current = { ...initial, qrDataUrl: rotation.source === initial.qrDataUrl ? rotation.qrDataUrl : initial.qrDataUrl };
  const [rotating, setRotating] = useState(false);
  const [invalidating, setInvalidating] = useState(false);
  // Revoking ends a live session for everyone still scanning and cannot be undone, and the
  // button sits directly beside the harmless "rotate", so it is confirmed rather than immediate.
  const [confirmInvalidate, setConfirmInvalidate] = useState(false);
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

  // Roll cadence comes from the subject's setting, resolved server-side and delivered on the
  // QR payload. Frozen from the initial value like `expiresAt` below: changing a subject's
  // interval mid-session must not retime a QR that is already on screen, it applies to the
  // next session. Falls back to the previous fixed cadence if the field is ever absent.
  const rollIntervalMsRef = useRef<number>(
    initialRef.current.rotateIntervalSeconds != null
      ? initialRef.current.rotateIntervalSeconds * 1000
      : DEFAULT_ROLL_INTERVAL_MS,
  );

  // Rolling timer refs
  const rollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRotationTimeRef = useRef<number>(Date.now() + rollIntervalMsRef.current);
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
    rotatingRef.current = true;
    setRotating(true);
    setError(null);
    try {
      // Use the dedicated rotate endpoint - it changes only the QR token,
      // never the session expiresAt, so the countdown is unaffected.
      const res = await sessionService.rotate(current.sessionId);
      // After the async call, re-check expiry - session may have expired while waiting
      if (isExpiredRef.current) return;
      // Only update the QR image - session expiry stays frozen at creation time
      setRotation({ source: initial.qrDataUrl, qrDataUrl: res.data.qrDataUrl });
      onRotated?.(res.data);
      nextRotationTimeRef.current = Date.now() + rollIntervalMsRef.current;
    } catch {
      setError(t("qrCard.rotateError"));
      nextRotationTimeRef.current = Date.now() + rollIntervalMsRef.current;
    } finally {
      rotatingRef.current = false;
      setRotating(false);
    }
  }, [current.sessionId, initial.qrDataUrl, onRotated, t]);

  // -- invalidate session -----------------------------------------------------
  const handleInvalidate = useCallback(async () => {
    if (invalidating) return;
    setConfirmInvalidate(false);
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
        timerDisplayRef.current.textContent = formatCountdown(remaining);
        timerDisplayRef.current.className = `font-mono font-semibold`;
      }
      if (headerTimerRef.current) {
        headerTimerRef.current.textContent = formatCountdown(remaining);
        headerTimerRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-warning" : "text-good"}`;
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

  // -- rolling token UI + auto-rotate -------------------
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
        const percent = (remainingMs / rollIntervalMsRef.current) * 100;
        rollProgressRef.current.style.width = `${Math.max(0, percent)}%`;
      }
      // Rotation changes server validity immediately, so it cannot be prefetched.
      if (remainingMs === 0 && !rotatingRef.current) void rotateRef.current();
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
    <article className="group relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200/72 shadow-[0_18px_48px_rgba(0,0,0,0.08)] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-border-hi">
      <QrCode aria-hidden="true" className="pointer-events-none absolute -right-8 -top-9 size-36 rotate-12 tapiz-glyph-soft" />
      <QrCode aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-10 size-28 -rotate-12 tapiz-glyph-soft" />

      <div className="relative grid min-h-96 grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(19rem,0.75fr)]">
        <QRImagePanel qrDataUrl={current.qrDataUrl} rotating={rotating} wrapperRef={wrapperRef} />

        <div className="flex min-w-0 flex-col border-t border-border/55 bg-ink-100/28 p-5 md:border-l md:border-t-0">
          {isExpired ? (
            <div className="mb-3 flex justify-end"><Badge variant="warning">{t("qrCard.sessionExpired")}</Badge></div>
          ) : null}

          <RollingQRHeader
            sessionNumberLabel={t("qrCard.sessionNumber", { number: current.sessionNumber })}
            sessionType={current.sessionType}
            fallbackLabel={t("qrCard.sessionFallback")}
            headerTimerRef={headerTimerRef}
          />

          <div className="mt-5">
            <RollingTokenStrip
              counterRef={rollCounterRef}
              progressRef={rollProgressRef}
              label={t("qrCard.refreshesIn")}
              tagline={t("qrCard.tokenTagline")}
            />
          </div>

          <div className="mt-auto pt-5">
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
              onInvalidate={() => setConfirmInvalidate(true)}
              onRotate={rotate}
            />
          </div>
        </div>
      </div>

      {confirmInvalidate && (
        <ConfirmDialog
          title={t("qrCard.revokeConfirmTitle")}
          description={t("qrCard.revokeConfirmDescription")}
          confirmLabel={t("qrCard.revokeBtn")}
          danger
          onConfirm={handleInvalidate}
          onCancel={() => setConfirmInvalidate(false)}
        />
      )}
    </article>
  );
});
