import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
// Student page for scanning a QR code to mark attendance via camera.
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { attendanceService } from "../../../features/attendance";
import { Button } from "@tapizlabs/ui";
import { Check, X, Scan, ArrowLeft, QrCode } from "@tapizlabs/ui";

import { InfoBanner } from "@tapizlabs/ui";
import { qrScanPayloadSchema } from "./scanSchema";
import { useApiError } from "../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../utils/readQRFrame";

type ScanState = "idle" | "scanning" | "success" | "error";

export default function ScanPage() {
  const { t } = useTranslation("misc");
  const { resolveApiError } = useApiError();
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const subjectId = searchParams.get("subjectId");

  const stopCamera = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startScan = async () => {
    setScanState("scanning");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        const result = await readQRFrame(video, canvasRef.current!);
        if (result) {
          stopCamera();
          try {
            const data = qrScanPayloadSchema.parse(JSON.parse(result));
            const res = await attendanceService.scan(data.sessionId, data.token);
            setScanState("success");
            setMessage(res.data.message);
          } catch (e: unknown) {
            setScanState("error");
            setMessage(resolveApiError(e, t("scan.camera.scanFailed")));
          }
          return;
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch { void 0;
      setScanState("error");
      setMessage(t("scan.camera.noAccess"));
    }
  };

  useEffect(() => () => stopCamera(), []);

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<QrCode size={18} />}
          title={t("scan.page.title")}
          subtitle={t("scan.page.subtitle")}
        />

        <InfoBanner text={t("scan.page.info")} />

        <section className="relative isolate mx-auto max-w-4xl overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-4 shadow-sm animate-scale-in [animation-delay:80ms] sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
            <QrCode className="absolute -right-9 -top-10 h-40 w-40 rotate-12 opacity-[0.055]" />
            <QrCode className="absolute -bottom-9 left-[58%] h-24 w-24 -rotate-6 opacity-[0.035]" />
          </div>

          <div className="relative z-10 grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_250px]">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg">
              <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />

              {scanState !== "scanning" ? (
                <div className="absolute inset-0 flex items-center justify-center bg-ink-100/72 backdrop-blur-sm">
                  {scanState === "success" ? (
                    <div className="px-6 text-center animate-bounce-in">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-good/25 bg-good/12 text-good shadow-sm">
                        <Check size={30} />
                      </div>
                      <p className="text-base font-semibold text-txt-1">{message}</p>
                    </div>
                  ) : null}
                  {scanState === "error" ? (
                    <div className="px-6 text-center animate-shake">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-warn/25 bg-warn/12 text-warn shadow-sm">
                        <X size={30} />
                      </div>
                      <p className="text-base font-semibold text-txt-1">{message}</p>
                    </div>
                  ) : null}
                  {scanState === "idle" ? (
                    <div className="text-center animate-fade-in">
                      <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
                        <Scan size={28} />
                      </span>
                      <p className="text-sm font-medium text-txt-2">{t("scan.camera.inactive")}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {scanState === "scanning" ? (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-6 rounded-2xl border border-white/35 bg-black/5">
                    <div className="absolute left-0 top-0 h-9 w-9 rounded-tl-xl border-l-4 border-t-4 border-primary-300" />
                    <div className="absolute right-0 top-0 h-9 w-9 rounded-tr-xl border-r-4 border-t-4 border-primary-300" />
                    <div className="absolute bottom-0 left-0 h-9 w-9 rounded-bl-xl border-b-4 border-l-4 border-primary-300" />
                    <div className="absolute bottom-0 right-0 h-9 w-9 rounded-br-xl border-b-4 border-r-4 border-primary-300" />
                    <div className="absolute left-3 right-3 h-0.5 bg-primary-300/80 shadow-[0_0_14px_var(--color-primary-300)] animate-[scan-line_2s_ease-in-out_infinite]" />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col justify-center gap-3 rounded-2xl border border-border/50 bg-ink-300/32 p-4">
              <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl border border-primary-300/18 bg-primary-300/9 text-primary-300">
                <Scan size={19} />
              </span>
              <p className="mb-2 text-sm leading-relaxed text-txt-3">
                {scanState === "scanning" ? t("scan.camera.starting") : t("scan.camera.inactive")}
              </p>
              {scanState !== "scanning" ? (
                <Button variant="primary" fullWidth onClick={startScan} icon={<Scan size={15} />} className="h-10 rounded-xl">
                  {scanState === "error" ? t("scan.camera.retry") : t("scan.camera.starting")}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => { stopCamera(); setScanState("idle"); }}
                  icon={<X size={14} />}
                  className="h-10 rounded-xl"
                >
                  {t("scan.camera.stopping")}
                </Button>
              )}
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate(`/dashboard${subjectId ? `?subjectId=${subjectId}` : ""}`)}
                icon={<ArrowLeft size={14} />}
                className="h-10 rounded-xl"
              >
                {t("notFound.back")}
              </Button>
            </div>
          </div>
        </section>
      </div>

      <style>{`@keyframes scan-line { 0% { top: 4px; opacity: 1; } 50% { top: calc(100% - 4px); opacity: 1; } 100% { top: 4px; opacity: 1; } }`}</style>
    </>
  );
}


