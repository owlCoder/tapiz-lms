import { useState, useRef } from "react";
import Layout from "../components/Layout";
import { SubjectSelector } from "../components/ui/SubjectSelector";
import { sessionService } from "../services/sessionService";
import type { QRGenerateResponse } from "../types";

export default function AssistantQRPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [qrData, setQrData]               = useState<QRGenerateResponse | null>(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [timeLeft, setTimeLeft]           = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const startCountdown = (seconds: number) => {
    setTimeLeft(seconds);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleGenerate = async () => {
    if (!subjectId || !sessionNumber) return;
    const num = parseInt(sessionNumber);
    if (isNaN(num) || num < 1) { setError("Unesite validan broj termina"); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await sessionService.generate(subjectId, num);
      setQrData(res.data);
      startCountdown(res.data.expiresInSeconds);
    } catch (e: unknown) {
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? "Greška pri generisanju QR koda");
    } finally {
      setLoading(false);
    }
  };

  const expired = timeLeft === 0 && qrData !== null;
  const timerColor = expired ? "text-red-500" : timeLeft <= 60 ? "text-amber-600" : "text-emerald-600";

  return (
    <Layout>
      <div className="max-w-lg mx-auto space-y-5">
        {/* Page title */}
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <h2 className="text-lg font-semibold text-gray-900">Generiši QR kod</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            QR kod važi {parseInt(import.meta.env.VITE_QR_EXPIRY ?? "300") / 60} minuta
          </p>
        </div>

        {/* Form card */}
        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Predmet</label>
            <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Broj termina</label>
            <input
              type="number"
              min="1"
              className="input-field"
              placeholder="npr. 1, 2, 3..."
              value={sessionNumber}
              onChange={(e) => setSessionNumber(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            />
          </div>

          {error && (
            <p
              className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg"
              style={{ animation: "var(--animate-shake)" }}
            >
              {error}
            </p>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading || !subjectId}
            className="btn-primary w-full py-2.5 text-sm"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Generisanje...
              </span>
            ) : "Generiši QR kod"}
          </button>
        </div>

        {/* QR card — scale in on appearance */}
        {qrData && (
          <div
            className="card text-center space-y-3"
            style={{ animation: "var(--animate-scale-in)" }}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="text-left" style={{ animation: "var(--animate-slide-in-left)", animationDelay: "100ms" }}>
                <p className="text-sm font-semibold text-gray-900">Termin #{qrData.sessionNumber}</p>
                <p className="text-xs text-gray-400">ID sesije: {qrData.sessionId}</p>
              </div>
              <div
                className={`text-right ${timerColor}`}
                style={{ animation: "var(--animate-slide-in-right)", animationDelay: "100ms" }}
              >
                <p className="text-2xl font-bold font-mono">
                  {expired ? "Istekao" : `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`}
                </p>
                <p className="text-xs">{expired ? "Generiši novi" : "preostalo"}</p>
              </div>
            </div>

            {/* QR image — pulse animation while active */}
            <div
              className={`relative inline-block rounded-xl overflow-hidden transition-all duration-500 ${
                expired ? "opacity-30 grayscale" : ""
              }`}
              style={!expired ? { animation: "var(--animate-blur-in)", animationDelay: "150ms" } : undefined}
            >
              <img src={qrData.qrDataUrl} alt="QR kod" className="w-64 h-64 mx-auto" />
              {!expired && timeLeft > 0 && (
                <div
                  className="absolute inset-0 rounded-xl pointer-events-none"
                  style={{
                    boxShadow: timeLeft <= 60
                      ? "0 0 0 3px #f59e0b40"
                      : "0 0 0 3px var(--color-primary-20050)",
                    animation: "var(--animate-pulse-soft)",
                  }}
                />
              )}
              {expired && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                  <span className="text-red-600 font-bold text-lg">ISTEKAO</span>
                </div>
              )}
            </div>

            {/* Countdown progress bar */}
            {!expired && (
              <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-1.5 rounded-full transition-all duration-1000"
                  style={{
                    width: `${(timeLeft / qrData.expiresInSeconds) * 100}%`,
                    backgroundColor: timeLeft <= 60 ? "#f59e0b" : "var(--color-primary-700)",
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
