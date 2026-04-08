import { useState, useRef, useEffect, useCallback, memo } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { Button } from "../../components/ui/Button";
import { sessionService } from "../../services/sessionService";
import * as Icon from "../../components/icons";
import { Skeleton } from "../../components/ui/Skeleton";
import { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";

const QRCard = memo(({ data }: { data: QRGenerateResponse }) => {
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef  = useRef<HTMLDivElement>(null);
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const intervalRef     = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    const totalSeconds = data.expiresInSeconds;
    const startedAt    = Date.now();

    const tick = () => {
      const elapsed   = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, totalSeconds - elapsed);

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent =
          `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className =
          `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-600" : "text-emerald-600"}`;
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.width     = `${(remaining / totalSeconds) * 100}%`;
        progressBarRef.current.style.backgroundColor =
          remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }

      if (remaining === 0) {
        clearInterval(intervalRef.current);
        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
      }
    };

    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => clearInterval(intervalRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.sessionId]);

  return (
    <div className="card text-center space-y-3" style={{ animation: "var(--animate-scale-in)" }}>
      <div className="flex items-center justify-between mb-1">
        <div className="text-left">
          <p className="text-sm font-semibold text-gray-900">Termin #{data.sessionNumber}</p>
          <p className="text-xs text-gray-400">ID sesije: {data.sessionId}</p>
        </div>
        <div className="text-right">
          <p ref={timerDisplayRef} className="text-2xl font-bold font-mono text-emerald-600" />
          <p className="text-xs text-gray-400">preostalo</p>
        </div>
      </div>

      <div ref={wrapperRef} className="relative inline-block rounded-xl overflow-hidden">
        <img src={data.qrDataUrl} alt="QR kod" className="w-64 h-64 mx-auto" />
        <div className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ boxShadow: "0 0 0 3px var(--color-primary-20050)", animation: "var(--animate-pulse-soft)" }} />
      </div>

      <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div ref={progressBarRef} className="h-1.5 rounded-full transition-all duration-1000"
          style={{ width: "100%", backgroundColor: "var(--color-primary-700)" }} />
      </div>
    </div>
  );
});

// ─── Page ───────────────────────────────────────────────────────────────────

export default function QRPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [loading, setLoading]             = useState(false);
  const [loadingActive, setLoadingActive] = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [activeQRs, setActiveQRs]         = useState<QRGenerateResponse[]>([]);

  const loadActive = useCallback(async (id: number) => {
    setLoadingActive(true);
    try {
      const res = await sessionService.getActive(id);
      setActiveQRs(res.data);
    } catch {
      // silently ignore
    } finally {
      setLoadingActive(false);
    }
  }, []);

  useEffect(() => {
    if (subjectId) {
      setActiveQRs([]);
      loadActive(subjectId);
    }
  }, [subjectId, loadActive]);

  const handleGenerate = async () => {
    if (!subjectId || !sessionNumber) return;
    const num = parseInt(sessionNumber);
    if (isNaN(num) || num < 1) { setError("Unesite validan broj termina"); return; }
    setLoading(true); setError(null);
    try {
      const res = await sessionService.generate(subjectId, num);
      setActiveQRs((prev) => [
        ...prev.filter((q) => q.sessionNumber !== num),
        res.data,
      ]);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      setError(err.response?.data?.message ?? "Greška pri kreiranju QR koda");
    } finally { setLoading(false); }
  };

  return (
    <Layout>
      <div className="max-w-lg mx-auto space-y-5">
        <PageHeader
          icon={<Icon.QrCode size={18} className="text-primary-600 mt-1" />}
          title="Kreiranje QR koda"
          subtitle={`QR kod važi ${parseInt(import.meta.env.VITE_QR_EXPIRY ?? "300") / 60} minuta`}
        />

        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div>
            <label className="label">Predmet</label>
            <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" />
          </div>
          <div>
            <label className="label">Broj termina</label>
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
            <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg flex items-center gap-2" style={{ animation: "var(--animate-shake)" }}>
              <Icon.Alert size={13} className="text-red-500 shrink-0" /> {error}
            </p>
          )}
          <Button
            variant="primary"
            fullWidth
            onClick={handleGenerate}
            disabled={!subjectId}
            loading={loading}
            icon={<Icon.QrCode size={15} />}
            size="lg"
          >
            {loading ? "Kreiranje..." : "Kreiranje QR koda"}
          </Button>
        </div>

        {subjectId && loadingActive && (
          <div className="space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <Skeleton className="h-3 w-36" />
            {[0, 1].map(i => (
              <div key={i} className="card flex flex-col items-center gap-4 py-8">
                <Skeleton className="h-48 w-48 rounded-xl" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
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
          <div className="card text-center text-gray-400 py-8">
            <Icon.QrCode size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nema aktivnih QR kodova</p>
            <p className="text-xs mt-1">Potrebno je kreirati novi kod</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
