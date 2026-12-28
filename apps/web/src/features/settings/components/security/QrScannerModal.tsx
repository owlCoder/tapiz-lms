import { useEffect, useRef, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { authService } from "@tapizlabs/sdk/auth";
import { BaseModal, Button, Check, QrCode, RefreshCw, X } from "@tapizlabs/ui";
import { readQRFrame } from "../../../../utils/readQRFrame";
import { getApiErrorCode } from "../../../../shared/hooks/useApiError";
import { QrSignInQuestion } from "../../../../shared/components/ui/QrSignInQuestion";

interface Props {
  onClose: () => void;
}

type ScanStatus = "scanning" | "ask" | "success" | "error" | "camera-denied";

const SCAN_INTERVAL = 300; // ms između frame-ova

export function QrScannerModal({ onClose }: Props) {
  const { t } = useNamespace("settings");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [status, setStatus] = useState<ScanStatus>("scanning");
  const [message, setMessage] = useState("");
  const [scanned, setScanned] = useState("");
  // Bumped by "try again": restarts the camera effect instead of reloading the whole app.
  const [attempt, setAttempt] = useState(0);

  const stopAll = () => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const handleClose = () => { stopAll(); onClose(); };

  const askAbout = (token: string) => {
    stopAll();
    setScanned(token);
    setStatus("ask");
  };

  const confirm = async () => {
    const token = scanned;
    // Cleared first, so a second click cannot send the same code twice.
    if (!token) return;
    setScanned("");
    try {
      await authService.qrConfirm(token);
      setStatus("success");
      setMessage(t("account.qrScanSuccess"));
      setTimeout(handleClose, 2000);
    } catch (err: unknown) {
      const code = getApiErrorCode(err);
      setStatus("error");
      if (code === "QR_CODE_ALREADY_USED") setMessage(t("account.qrScanUsed"));
      else if (code === "QR_CODE_NOT_FOUND") setMessage(t("account.qrScanExpired"));
      else setMessage(t("account.qrScanFail"));
    }
  };

  const scanFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !intervalRef.current) return;
    const url = await readQRFrame(video, canvas);
    // The scan may have been stopped (closed, or another frame matched) while decoding.
    if (!url || !intervalRef.current) return;
    // Proveravamo da li URL sadrži /qr-confirm?token= - zaštita od skeniranja random QR-ova
    const match = url.match(/[?&]token=([a-f0-9-]{36})/);
    if (!match) return;
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    askAbout(match[1]);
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
          // play() rejects when the modal closes mid-start; the cleanup already stopped the stream.
          videoRef.current.play().catch(() => {});
        }
        intervalRef.current = setInterval(() => { void scanFrame(); }, SCAN_INTERVAL);
      })
      .catch(() => {
        if (!cancelled) setStatus("camera-denied");
      });
    return () => { cancelled = true; stopAll(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retry = () => {
    setMessage("");
    setStatus("scanning");
    setAttempt((value) => value + 1);
  };


  return (
    <BaseModal
      isOpen
      onClose={handleClose}
      title={t("account.qrScanning")}
      subtitle={t("account.qrScanInstruction")}
      icon={<QrCode size={20} />}
      size="sm"
      closeLabel={t("account.qrScanClose")}
    >
        <div className="flex flex-col items-center gap-4">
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

          {status === "ask" && <QrSignInQuestion onConfirm={() => { void confirm(); }} onCancel={handleClose} />}

          {status === "camera-denied" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full border border-warn/25 bg-warn/10 text-warn">
                <X size={22} />
              </span>
              <p className="text-sm text-txt-2">{t("account.qrScanError")}</p>
              <Button variant="secondary" icon={<RefreshCw size={14} />} onClick={retry}>
                {t("account.qrScanning")}
              </Button>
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
                onClick={retry}
              >
                {t("account.qrScanning")}
              </Button>
            </div>
          )}
        </div>
    </BaseModal>
  );
}
