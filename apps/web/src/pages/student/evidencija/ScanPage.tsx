// Student page for scanning a QR code to mark attendance via camera.
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { attendanceService } from "../../../features/attendance/services/attendanceService";
import Layout from "../../../shared/components/layout/UILayout";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Check, X, Scan, ArrowLeft, QrCode, Info } from "../../../shared/components/icons";
import { PageHeader } from "../../../shared/components/shared/PageHeader";

type ScanState = "idle" | "scanning" | "success" | "error";

async function readQRFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): Promise<string | null> {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || video.readyState < 2) return null;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);

  if ("BarcodeDetector" in window) {
    try {
      const detector = new (window as Window & { BarcodeDetector: { new(opts: object): { detect(src: HTMLCanvasElement): Promise<{ rawValue: string }[]> } } }).BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(canvas);
      return codes[0]?.rawValue ?? null;
    } catch { void 0; }
  }

  const { default: jsQR } = await import("jsqr");
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, imageData.width, imageData.height);
  return code?.data ?? null;
}

export default function ScanPage() {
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
            const data = JSON.parse(result);
            const res = await attendanceService.scan(data.sessionId, data.token);
            setScanState("success");
            setMessage(res.data.message);
          } catch (e: unknown) {
            setScanState("error");
            const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
            setMessage(axiosErr.response?.data?.message ?? "Greška pri skeniranju");
          }
          return;
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch { void 0;
      setScanState("error");
      setMessage("Nije moguce pristupiti kameri");
    }
  };

  useEffect(() => () => stopCamera(), []);

  return (
    <Layout wide>
      <div className="space-y-5">
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <PageHeader
            icon={<QrCode size={18} className="text-primary-600 mt-1" />}
            title="Skenirajte QR kod"
            subtitle="Usmerite kameru prema QR kodu na ekranu asistenta"
          />
        </div>

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700 dark:bg-primary-950 dark:border-primary-900 dark:text-primary-300">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Skenirajte QR kod koji asistent prikazuje na projekciji ili monitoru da biste evidentirali prisustvo na
            terminu. Usmerite kameru prema kodu i sacekajte potvrdu.
          </p>
        </div>

        <div
          className="md:max-w-sm md:mx-auto relative rounded-2xl overflow-hidden bg-white dark:bg-gray-900 aspect-square shadow-lg"
          style={{ animation: "var(--animate-scale-in)", animationDelay: "80ms" }}
        >
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          <canvas ref={canvasRef} className="hidden" />

          {scanState !== "scanning" && (
            <div className="absolute inset-0 flex items-center justify-center">
              {scanState === "success" && (
                <div className="text-center px-6" style={{ animation: "var(--animate-bounce-in)" }}>
                  <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Check size={32} className="text-white" />
                  </div>
                  <p className="font-semibold text-base text-gray-900 dark:text-gray-100">{message}</p>
                </div>
              )}
              {scanState === "error" && (
                <div className="text-center px-6" style={{ animation: "var(--animate-shake)" }}>
                  <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
                    <X size={32} className="text-white" />
                  </div>
                  <p className="font-semibold text-base text-gray-900 dark:text-gray-100">{message}</p>
                </div>
              )}
              {scanState === "idle" && (
                <div className="text-center" style={{ animation: "var(--animate-fade-in)" }}>
                  <Scan size={48} className="mx-auto mb-2 text-primary-500" />
                  <p className="text-sm text-gray-600 dark:text-gray-400">Kamera nije aktivna</p>
                </div>
              )}
            </div>
          )}

          {scanState === "scanning" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-6 border-2 border-white/30 rounded-xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-400 rounded-br-lg" />
                <div
                  className="absolute left-0 right-0 h-0.5 bg-primary-400/70"
                  style={{ animation: "scan-line 2s ease-in-out infinite" }}
                />
              </div>
            </div>
          )}
        </div>

        <div
          className="flex gap-3 md:max-w-sm md:mx-auto"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}
        >
          {scanState !== "scanning" ? (
            <Button variant="primary" fullWidth size="lg" onClick={startScan} icon={<Scan size={16} />}>
              {scanState === "error" ? "Pokušajte ponovo" : "Pokretanje kamere"}
            </Button>
          ) : (
            <Button
              variant="secondary"
              fullWidth
              size="lg"
              onClick={() => { stopCamera(); setScanState("idle"); }}
              icon={<X size={15} />}
            >
              Zaustavljanje
            </Button>
          )}
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate(`/dashboard${subjectId ? `?subjectId=${subjectId}` : ""}`)}
            icon={<ArrowLeft size={15} />}
          >
            Nazad
          </Button>
        </div>
      </div>

      <style>{`@keyframes scan-line { 0% { top: 4px; opacity: 1; } 50% { top: calc(100% - 4px); opacity: 1; } 100% { top: 4px; opacity: 1; } }`}</style>
    </Layout>
  );
}
