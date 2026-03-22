import { useState, useRef, useEffect, useCallback } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { Spinner } from "../../components/ui/Spinner";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../types";

interface ActiveQR extends QRGenerateResponse {
  timeLeft: number;
}

export default function QRPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [loading, setLoading]             = useState(false);
  const [loadingActive, setLoadingActive] = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [activeQRs, setActiveQRs]         = useState<ActiveQR[]>([]);
  const tickerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const startActiveTicker = useCallback(() => {
    clearInterval(tickerRef.current);
    tickerRef.current = setInterval(() => {
      setActiveQRs((prev) => {
        const updated = prev
          .map((q) => ({ ...q, timeLeft: q.timeLeft - 1 }))
          .filter((q) => q.timeLeft > 0);
        if (updated.length === 0) clearInterval(tickerRef.current);
        return updated;
      });
    }, 1000);
  }, []);

  const loadActive = useCallback(async (id: number) => {
    setLoadingActive(true);
    try {
      const res = await sessionService.getActive(id);
      const mapped: ActiveQR[] = res.data.map((q) => ({
        ...q,
        timeLeft: q.expiresInSeconds,
      }));
      setActiveQRs(mapped);
      if (mapped.length > 0) startActiveTicker();
    } catch {
      // silently ignore
    } finally {
      setLoadingActive(false);
    }
  }, [startActiveTicker]);

  useEffect(() => {
    if (subjectId) {
      setActiveQRs([]);
      loadActive(subjectId);
    }
    return () => clearInterval(tickerRef.current);
  }, [subjectId, loadActive]);

  const handleGenerate = async () => {
    if (!subjectId || !sessionNumber) return;
    const num = parseInt(sessionNumber);
    if (isNaN(num) || num < 1) { setError("Unesite validan broj termina"); return; }
    setLoading(true); setError(null);
    try {
      const res = await sessionService.generate(subjectId, num);
      const newQR: ActiveQR = { ...res.data, timeLeft: res.data.expiresInSeconds };
      setActiveQRs((prev) => {
        const filtered = prev.filter((q) => q.sessionNumber !== num);
        return [...filtered, newQR];
      });
      startActiveTicker();
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      setError(err.response?.data?.message ?? "Greška pri generisanju QR koda");
    } finally { setLoading(false); }
  };

  const QRCard = ({ data }: { data: ActiveQR }) => {
    const tLeft = data.timeLeft;
    const color = tLeft <= 60 ? "text-amber-600" : "text-emerald-600";
    return (
      <div className="card text-center space-y-3" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between mb-1">
          <div className="text-left" style={{ animation: "var(--animate-slide-in-left)", animationDelay: "100ms" }}>
            <p className="text-sm font-semibold text-gray-900">Termin #{data.sessionNumber}</p>
            <p className="text-xs text-gray-400">ID sesije: {data.sessionId}</p>
          </div>
          <div className={`text-right ${color}`} style={{ animation: "var(--animate-slide-in-right)", animationDelay: "100ms" }}>
            <p className="text-2xl font-bold font-mono">
              {`${Math.floor(tLeft / 60)}:${String(tLeft % 60).padStart(2, "0")}`}
            </p>
            <p className="text-xs">preostalo</p>
          </div>
        </div>

        <div className="relative inline-block rounded-xl overflow-hidden"
          style={{ animation: "var(--animate-blur-in)", animationDelay: "150ms" }}>
          <img src={data.qrDataUrl} alt="QR kod" className="w-64 h-64 mx-auto" />
          <div className="absolute inset-0 rounded-xl pointer-events-none"
            style={{ boxShadow: tLeft <= 60 ? "0 0 0 3px #f59e0b40" : "0 0 0 3px var(--color-primary-20050)", animation: "var(--animate-pulse-soft)" }} />
        </div>

        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
          <div className="h-1.5 rounded-full transition-all duration-1000"
            style={{ width: `${(tLeft / data.expiresInSeconds) * 100}%`, backgroundColor: tLeft <= 60 ? "#f59e0b" : "var(--color-primary-700)" }} />
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <div className="max-w-lg mx-auto space-y-5">
        <PageHeader title="Generiši QR kod" subtitle={`QR kod važi ${parseInt(import.meta.env.VITE_QR_EXPIRY ?? "300") / 60} minuta`} />

        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Predmet</label>
            <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Broj termina</label>
            <input type="number" min="1" className="input-field" placeholder="npr. 1, 2, 3..."
              value={sessionNumber} onChange={(e) => setSessionNumber(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGenerate()} />
          </div>
          {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg" style={{ animation: "var(--animate-shake)" }}>{error}</p>}
          <button onClick={handleGenerate} disabled={loading || !subjectId} className="btn-primary w-full py-2.5 text-sm">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                Generisanje...
              </span>
            ) : "Generiši QR kod"}
          </button>
        </div>

        {subjectId && loadingActive && (
          <div className="text-center py-6 text-gray-400">
            <Spinner className="mx-auto mb-2" />
            <p className="text-xs">Učitavanje aktivnih kodova...</p>
          </div>
        )}

        {!loadingActive && activeQRs.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1">
              Aktivni QR kodovi ({activeQRs.length})
            </p>
            {activeQRs.map((q) => (
              <QRCard key={q.sessionId} data={q} />
            ))}
          </div>
        )}

        {subjectId && !loadingActive && activeQRs.length === 0 && (
          <div className="text-center text-gray-400 py-8 card">
            <svg className="mx-auto mb-3 opacity-30" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              <rect x="5" y="5" width="3" height="3" fill="currentColor"/><rect x="16" y="5" width="3" height="3" fill="currentColor"/>
              <rect x="5" y="16" width="3" height="3" fill="currentColor"/><path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 17v3"/>
            </svg>
            <p className="text-sm">Nema aktivnih QR kodova</p>
            <p className="text-xs mt-1">Generiši novi kod gore</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
