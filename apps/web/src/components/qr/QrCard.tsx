// Card showing a generated QR code for session check-in.
// FIX: timer no longer resets when the same session's QR is refreshed —
//      the effect depends only on sessionId, not on expiresAt.
//      expiresAt is stored in a ref and updated only when a genuinely
//      new (future) expiry arrives.
import { memo, useRef, useEffect } from "react";
import { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";

type QRCardData = QRGenerateResponse & { expiresAt: string };

export const QRCard = memo(({ data }: { data: QRCardData }) => {
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef  = useRef<HTMLDivElement>(null);
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const intervalRef     = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  // Store the expiry that was captured when this session card first mounted,
  // or the latest expiry if it moved further into the future (QR regenerated).
  const expiryRef       = useRef<number>(new Date(data.expiresAt).getTime());
  const totalSecondsRef = useRef<number>(data.expiresInSeconds);

  // Keep expiresAt in sync across renders without restarting the interval.
  const newExpiry = new Date(data.expiresAt).getTime();
  if (newExpiry > expiryRef.current) {
    expiryRef.current      = newExpiry;
    totalSecondsRef.current = data.expiresInSeconds;
  }

  // Start the interval once per sessionId mount; never restart on QR refresh.
  useEffect(() => {
    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor((expiryRef.current - Date.now()) / 1000),
      );

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className   = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-600" : "text-emerald-600"}`;
      }

      if (progressBarRef.current) {
        const pct = (remaining / totalSecondsRef.current) * 100;
        progressBarRef.current.style.width           = `${pct}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }

      if (remaining <= 0) {
        clearInterval(intervalRef.current);
        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
      }
    };

    updateTimer();
    intervalRef.current = setInterval(updateTimer, 1000);
    return () => clearInterval(intervalRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.sessionId]); // only restart timer for a different session card

  return (
    <div className="card text-center space-y-3" style={{ animation: "var(--animate-scale-in)" }}>
      <div className="flex items-center justify-between mb-1">
        <div className="text-left">
          <p className="text-sm font-semibold text-gray-900">Termin #{data.sessionNumber}</p>
          <p className="text-xs text-gray-400">{data.sessionType ?? "—"}</p>
          <p className="text-xs text-gray-300">ID sesije: {data.sessionId}</p>
        </div>
        <div className="text-right">
          <p ref={timerDisplayRef} className="text-2xl font-bold font-mono text-emerald-600" />
          <p className="text-xs text-gray-400">preostalo</p>
        </div>
      </div>

      <div ref={wrapperRef} className="relative inline-block rounded-xl overflow-hidden">
        <img src={data.qrDataUrl} alt="QR kod" className="w-64 h-64 mx-auto" />
        <div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ boxShadow: "0 0 0 3px var(--color-primary-20050)", animation: "var(--animate-pulse-soft)" }}
        />
      </div>

      <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          ref={progressBarRef}
          className="h-1.5 rounded-full transition-all duration-1000"
          style={{ width: "100%", backgroundColor: "var(--color-primary-700)" }}
        />
      </div>
    </div>
  );
});