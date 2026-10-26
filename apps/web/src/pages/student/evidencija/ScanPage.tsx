import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
// Student page for scanning a QR code to mark attendance via camera.
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../shared/queryKeys";
import { useNamespace } from "../../../i18n/useNamespace";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { attendanceService } from "../../../features/attendance";
import { Button } from "@tapizlabs/ui";
import { Camera, Check, X, Scan, ArrowLeft, QrCode, Shield, Smartphone } from "@tapizlabs/ui";

import { qrScanPayloadSchema } from "./scanSchema";
import { useApiError } from "../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../utils/readQRFrame";

type ScanState = "idle" | "scanning" | "success" | "error";

function parseScanPayload(raw: string) {
  try {
    const parsed = qrScanPayloadSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export default function ScanPage() {
  const { t } = useNamespace("misc");
  const queryClient = useQueryClient();
  const { resolveApiError } = useApiError();
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const generationRef = useRef(0);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const subjectId = searchParams.get("subjectId");

  const stopCamera = (invalidate = true) => {
    if (invalidate) generationRef.current += 1;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startScan = async () => {
    stopCamera();
    const generation = generationRef.current;
    setScanState("scanning");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (generationRef.current !== generation) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        // The camera may have been stopped while a decode was in flight.
        if (!streamRef.current || generationRef.current !== generation) return;
        const result = await readQRFrame(video, canvasRef.current!);
        if (!streamRef.current || generationRef.current !== generation) return;
        // A QR that is not an attendance code (a poster, a link) keeps the camera scanning
        // instead of ending the attempt with an error.
        const data = result ? parseScanPayload(result) : null;
        if (data) {
          stopCamera(false);
          try {
            const res = await attendanceService.scan(data.sessionId, data.token);
            if (generationRef.current !== generation) return;
            void queryClient.invalidateQueries({ queryKey: ["attendances", "my"] });
            void queryClient.invalidateQueries({ queryKey: qk.attendanceMyAll() });
            void queryClient.invalidateQueries({ queryKey: ["sessions", "student"] });
            setScanState("success");
            setMessage(res.data.message);
          } catch (e: unknown) {
            if (generationRef.current !== generation) return;
            setScanState("error");
            setMessage(resolveApiError(e, t("scan.camera.scanFailed")));
          }
          return;
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch { void 0;
      if (generationRef.current !== generation) return;
      stopCamera();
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

        <section className="tapiz-card relative isolate w-full overflow-hidden animate-scale-in [animation-delay:80ms]">
          <div aria-hidden="true" className="absolute -left-24 -top-28 z-0 h-80 w-80 rounded-full bg-(--tapiz-selected-soft) blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
            <QrCode className="absolute -right-10 -top-12 h-40 w-40 rotate-12 tapiz-glyph" />
            <QrCode className="absolute -bottom-10 -left-10 h-40 w-40 -rotate-12 tapiz-glyph" />
            <QrCode className="absolute bottom-12 left-[58%] h-20 w-20 rotate-6 tapiz-glyph-soft" />
          </div>

          {scanState === "idle" ? (
            <div className="relative z-10 grid min-h-105 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center sm:px-10">
                <span className="tapiz-icon-tile mb-5 flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm">
                  <Scan size={27} />
                </span>
                <p className="text-lg font-semibold text-txt-1">{t("scan.camera.inactive")}</p>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-txt-3">
                  {t("scan.camera.emptyDescription")}
                </p>
                <Button
                  variant="primary"
                  onClick={startScan}
                  icon={<Camera size={15} />}
                  className="mt-6"
                >
                  {t("scan.camera.start")}
                </Button>
              </div>

              <div className="flex flex-col justify-center gap-3 border-t border-border/50 bg-ink-300/35 p-5 sm:p-6 lg:border-l lg:border-t-0">
                {[
                  { icon: <Shield size={17} />, label: t("scan.camera.steps.camera") },
                  { icon: <Smartphone size={17} />, label: t("scan.camera.steps.point") },
                  { icon: <Check size={17} />, label: t("scan.camera.steps.confirmation") },
                ].map((step, index) => (
                  <div key={index} className="tapiz-card flex items-center gap-3 p-3.5">
                    <span className="tapiz-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                      {step.icon}
                    </span>
                    <span className="text-sm font-semibold leading-snug text-txt-2">{step.label}</span>
                    <span className="ml-auto text-xs font-semibold tabular-nums text-txt-4">0{index + 1}</span>
                  </div>
                ))}
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => navigate(`/dashboard?tab=attendance${subjectId ? `&subjectId=${encodeURIComponent(subjectId)}` : ""}`)}
                  icon={<ArrowLeft size={14} />}
                  className="mt-1"
                >
                  {t("notFound.back")}
                </Button>
              </div>
            </div>
          ) : (
          <div className="relative z-10 grid items-center gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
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
              <span className="tapiz-icon-tile mb-1 flex h-11 w-11 items-center justify-center rounded-xl">
                <Scan size={19} />
              </span>
              <p className="mb-2 text-sm leading-relaxed text-txt-3">
                {scanState === "scanning" ? t("scan.camera.starting") : message}
              </p>
              {scanState !== "scanning" ? (
                <Button variant="primary" fullWidth onClick={startScan} icon={<Camera size={15} />}>
                  {scanState === "error" ? t("scan.camera.retry") : t("scan.camera.starting")}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => { stopCamera(); setScanState("idle"); }}
                  icon={<X size={14} />}
                >
                  {t("scan.camera.stop")}
                </Button>
              )}
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate(`/dashboard?tab=attendance${subjectId ? `&subjectId=${encodeURIComponent(subjectId)}` : ""}`)}
                icon={<ArrowLeft size={14} />}
              >
                {t("notFound.back")}
              </Button>
            </div>
          </div>
          )}
        </section>
      </div>

      <style>{`@keyframes scan-line { 0% { top: 4px; opacity: 1; } 50% { top: calc(100% - 4px); opacity: 1; } 100% { top: 4px; opacity: 1; } }`}</style>
    </>
  );
}
