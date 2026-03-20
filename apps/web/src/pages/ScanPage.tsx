import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { attendanceService } from "../services/attendanceService";
import Layout from "../components/Layout";
import { BrowserQRCodeReader } from "@zxing/browser";

type ScanState = "idle" | "scanning" | "success" | "error";

export default function ScanPage() {
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [message, setMessage]     = useState("");
  const videoRef    = useRef<HTMLVideoElement>(null);
  const readerRef   = useRef<BrowserQRCodeReader | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const navigate    = useNavigate();
  const [searchParams] = useSearchParams();
  const subjectId = searchParams.get("subjectId");

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
  };

  const startScan = async () => {
    setScanState("scanning");
    setMessage("");
    try {
      const reader = new BrowserQRCodeReader();
      readerRef.current = reader;
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current!,
        async (result, err) => {
          if (!result) return;
          stopCamera();
          try {
            const data = JSON.parse(result.getText());
            const res = await attendanceService.scan(data.sessionId, data.token);
            setScanState("success");
            setMessage(res.data.message);
            setTimeout(() => navigate(`/dashboard${subjectId ? `?subjectId=${subjectId}` : ""}`), 2500);
          } catch (e: unknown) {
            setScanState("error");
            const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
            setMessage(axiosErr.response?.data?.message ?? "Greška pri skeniranju");
          }
        },
      );
      controlsRef.current = controls;
    } catch {
      setScanState("error");
      setMessage("Nije moguće pristupiti kameri");
    }
  };

  useEffect(() => () => stopCamera(), []);

  return (
    <Layout>
      <div className="max-w-sm mx-auto space-y-5">
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <h2 className="text-lg font-semibold text-gray-900">Skeniraj QR kod</h2>
          <p className="text-sm text-gray-400 mt-0.5">Usmeri kameru prema QR kodu na ekranu asistenta</p>
        </div>

        {/* Camera view */}
        <div
          className="relative rounded-2xl overflow-hidden bg-gray-900 aspect-square shadow-lg"
          style={{ animation: "var(--animate-scale-in)", animationDelay: "80ms" }}
        >
          <video ref={videoRef} className="w-full h-full object-cover" />

          {/* Overlay when not scanning */}
          {scanState !== "scanning" && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80">
              {scanState === "success" && (
                <div className="text-center px-6" style={{ animation: "var(--animate-bounce-in)" }}>
                  <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <p className="text-white font-semibold text-base">{message}</p>
                  <p className="text-gray-400 text-sm mt-1">Preusmeravanje...</p>
                </div>
              )}
              {scanState === "error" && (
                <div className="text-center px-6" style={{ animation: "var(--animate-shake)" }}>
                  <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </div>
                  <p className="text-white font-semibold text-base">{message}</p>
                </div>
              )}
              {scanState === "idle" && (
                <div className="text-center" style={{ animation: "var(--animate-fade-in)" }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-2">
                    <path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" />
                    <path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                    <line x1="7" y1="12" x2="17" y2="12" />
                  </svg>
                  <p className="text-gray-400 text-sm">Kamera nije aktivna</p>
                </div>
              )}
            </div>
          )}

          {/* Scanning corners overlay with animated scan line */}
          {scanState === "scanning" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-6 border-2 border-white/30 rounded-xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-400 rounded-br-lg" />
                {/* Animated scan line */}
                <div
                  className="absolute left-0 right-0 h-0.5 bg-primary-400/70"
                  style={{
                    animation: "scan-line 2s ease-in-out infinite",
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}>
          {scanState !== "scanning" ? (
            <button onClick={startScan} className="btn-primary flex-1 py-3 text-sm gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              {scanState === "error" ? "Pokušaj ponovo" : "Pokreni kameru"}
            </button>
          ) : (
            <button onClick={() => { stopCamera(); setScanState("idle"); }} className="btn-secondary flex-1 py-3 text-sm">
              Zaustavi
            </button>
          )}
          <button
            onClick={() => navigate(`/dashboard${subjectId ? `?subjectId=${subjectId}` : ""}`)}
            className="btn-secondary px-4 py-3 text-sm"
          >
            Nazad
          </button>
        </div>
      </div>

      {/* Scan line keyframe */}
      <style>{`
        @keyframes scan-line {
          0%   { top: 4px;   opacity: 1; }
          50%  { top: calc(100% - 4px); opacity: 1; }
          100% { top: 4px;   opacity: 1; }
        }
      `}</style>
    </Layout>
  );
}
