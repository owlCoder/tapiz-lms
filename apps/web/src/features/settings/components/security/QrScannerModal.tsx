import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { authService } from "@tapizlabs/sdk/auth";
import { Button, Check, QrCode, RefreshCw, X } from "@tapizlabs/ui";

// jsQR je lightweight lib za dekodovanje QR iz canvas-a
// Ako nije instaliran, fallback na manual URL unos nije potreban - koristimo dinamicki import
let jsQR: ((data: Uint8ClampedArray, width: number, height: number) => { data: string } | null) | null = null;
import("jsqr").then((m) => { jsQR = m.default; }).catch(() => {});

interface Props {
  onClose: () => void;
}

type ScanStatus = "scanning" | "success" | "error" | "camera-denied";

const SCAN_INTERVAL = 300; // ms između frame-ova

export function QrScannerModal({ onClose }: Props) {
  const { t } = useNamespace("settings");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [status, setStatus] = useState<ScanStatus>("scanning");
  const [message, setMessage] = useState("");

  const stopAll = () => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const handleClose = () => { stopAll(); onClose(); };

  const handleToken = async (token: string) => {
    stopAll();
    try {
      await authService.qrConfirm(token);
      setStatus("success");
      setMessage(t("account.qrScanSuccess"));
      setTimeout(handleClose, 2000);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ error?: string }>;
      const msg = ax?.response?.data?.error ?? "";
      setStatus("error");
      if (msg.includes("iskorišćen") || msg.includes("used")) setMessage(t("account.qrScanUsed"));
      else if (msg.includes("istekao") || msg.includes("expired")) setMessage(t("account.qrScanExpired"));
      else setMessage(t("account.qrScanFail"));
    }
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !jsQR) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height);
    if (!code) return;
    // Proveravamo da li URL sadrži /qr-confirm?token= - zaštita od skeniranja random QR-ova
    const url = code.data;
    const match = url.match(/[?&]token=([a-f0-9-]{36})/);
    if (!match) return;
    clearInterval(intervalRef.current!);
    intervalRef.current = null;
    handleToken(match[1]);
  };

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        intervalRef.current = setInterval(scanFrame, SCAN_INTERVAL);
      })
      .catch(() => {
        if (!cancelled) setStatus("camera-denied");
      });
    return () => { cancelled = true; stopAll(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") handleClose(); };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: "color-mix(in srgb, var(--color-ink-000) 74%, transparent)", backdropFilter: "blur(8px)" }}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={t("account.qrScanning")} className="w-full overflow-hidden rounded-t-2xl border border-border/65 bg-ink-200 shadow-(--tapiz-shadow-lg) animate-scale-in motion-reduce:animate-none sm:max-w-md sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/60 bg-ink-200/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><QrCode size={18} /></span>
            <div>
              <h2 className="font-display text-sm-plus font-bold text-txt-1">{t("account.qrScanning")}</h2>
              <p className="mt-0.5 text-xs text-txt-2">{t("account.qrScanInstruction")}</p>
            </div>
          </div>
          <button type="button" aria-label={t("account.qrScanClose")} onClick={handleClose} className="grid size-9 place-items-center rounded-xl border border-transparent text-txt-3 transition-colors motion-reduce:transition-none hover:border-border hover:bg-ink-300 hover:text-txt-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/65">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center gap-4 p-5">
          {(status === "scanning") && (
            <>
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border-hi/70 bg-black shadow-inner">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                {/* QR viewfinder overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 relative">
                    <span className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-primary-400 rounded-tl" />
                    <span className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-primary-400 rounded-tr" />
                    <span className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-primary-400 rounded-bl" />
                    <span className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-primary-400 rounded-br" />
                    {/* scan line */}
                    <span className="absolute left-1 right-1 h-0.5 bg-primary-400/70 animate-[scanline_2s_ease-in-out_infinite] motion-reduce:animate-none" style={{ top: "50%" }} />
                  </div>
                </div>
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </>
          )}

          {status === "camera-denied" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full border border-warn/25 bg-warn/10 text-warn">
                <X size={22} />
              </span>
              <p className="text-sm text-txt-2">{t("account.qrScanError")}</p>
            </div>
          )}

          {status === "success" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full border border-good/25 bg-good/10 text-good">
                <Check size={22} />
              </span>
              <p className="text-sm text-txt-2">{message}</p>
            </div>
          )}

          {status === "error" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full border border-warn/25 bg-warn/10 text-warn">
                <X size={22} />
              </span>
              <p className="text-sm text-txt-2">{message}</p>
              <Button
                variant="secondary"
                icon={<RefreshCw size={14} />}
                onClick={() => { setStatus("scanning"); window.location.reload(); }}
              >
                {t("account.qrScanning")}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
