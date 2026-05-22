import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNamespace } from "../../../i18n/useNamespace";
import { authService } from "../../../services/authService";
import { X } from "../../../shared/components/icons";

// jsQR je lightweight lib za dekodovanje QR iz canvas-a
// Ako nije instaliran, fallback na manual URL unos nije potreban — koristimo dinamicki import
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
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? "";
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
    // Proveravamo da li URL sadrži /qr-confirm?token= — zaštita od skeniranja random QR-ova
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

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(3px)" }}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="w-full sm:max-w-sm bg-ink-100 border border-border-hi border-t-2 border-t-primary-300 overflow-hidden"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-display text-sm font-bold text-txt-1">{t("account.qrScanning")}</h2>
          <button onClick={handleClose} className="w-7 h-7 flex items-center justify-center text-txt-3 hover:text-txt-1 transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col items-center gap-4">
          {(status === "scanning") && (
            <>
              <p className="text-sm text-txt-3 text-center">{t("account.qrScanInstruction")}</p>
              <div className="relative w-full aspect-square bg-black overflow-hidden rounded-xl">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                {/* QR viewfinder overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 relative">
                    <span className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-primary-400 rounded-tl" />
                    <span className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-primary-400 rounded-tr" />
                    <span className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-primary-400 rounded-bl" />
                    <span className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-primary-400 rounded-br" />
                    {/* scan line */}
                    <span className="absolute left-1 right-1 h-0.5 bg-primary-400/70 animate-[scanline_2s_ease-in-out_infinite]" style={{ top: "50%" }} />
                  </div>
                </div>
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </>
          )}

          {status === "camera-denied" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
                </svg>
              </div>
              <p className="text-sm text-txt-2">{t("account.qrScanError")}</p>
            </div>
          )}

          {status === "success" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm text-txt-2">{message}</p>
            </div>
          )}

          {status === "error" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
                </svg>
              </div>
              <p className="text-sm text-txt-2">{message}</p>
              <button
                onClick={() => { setStatus("scanning"); /* ponovo startuj kameru */ window.location.reload(); }}
                className="text-sm font-medium text-primary-500 hover:text-primary-400 transition-colors"
              >
                {t("account.qrScanning")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
