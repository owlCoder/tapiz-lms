// Assistant page that generates and displays a session check-in QR code.
import { useState, useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useActiveSessions } from "../../../features/attendance/hooks/useSessionQueries";
import { qk } from "../../../shared/queryKeys";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { Button } from "../../../shared/components/ui/forms/Button";
import { sessionService } from "../../../features/attendance/services/sessionService";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import { QRGenerateResponse } from "../../../shared/models/QRGenerateResponse";
import { Alert, QrCode, Info } from "../../../shared/components/icons";
import { RollingQRCard } from "../../../features/attendance/components/qr/RollingQRCard";
import { SESSION_TYPES, type SessionType } from "../../../shared/models/Session";

export default function QRPage() {
  const qc = useQueryClient();
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [sessionType, setSessionType]     = useState<SessionType>("Računarske vežbe");
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);

  const { data: activeQRs = [], isLoading: loadingActive } = useActiveSessions(subjectId);

  // Stable sort by sessionId to prevent reordering on re-renders
  const sortedActiveQRs = useMemo(() => {
    return [...activeQRs].sort((a, b) => a.sessionId - b.sessionId);
  }, [activeQRs]);

  const handleGenerate = async () => {
    if (!subjectId || !sessionNumber) return;
    const num = parseInt(sessionNumber);
    if (isNaN(num) || num < 1) { setError("Unesite validan broj termina"); return; }
    setLoading(true); setError(null);
    try {
      const res = await sessionService.generate(subjectId, num, sessionType);
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(subjectId), (prev = []) => {
        const filtered = prev.filter((q) => q.sessionNumber !== num || q.sessionType !== sessionType);
        return [...filtered, res.data];
      });
      qc.invalidateQueries({ queryKey: qk.sessions(subjectId) });
      qc.invalidateQueries({ queryKey: qk.sessionsActive(subjectId) });
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      setError(err.response?.data?.message ?? "Greška pri kreiranju QR koda");
    } finally { setLoading(false); }
  };

  const handleRotated = useCallback(
    (next: QRGenerateResponse) => {
      if (!subjectId) return;
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(subjectId), (prev = []) => [
        ...prev.filter((q) => q.sessionId !== next.sessionId),
        next,
      ]);
    },
    [qc, subjectId],
  );

  const handleInvalidated = useCallback(
    (sessionId: number) => {
      if (!subjectId) return;
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(subjectId), (prev = []) =>
        prev.filter((q) => q.sessionId !== sessionId),
      );
      qc.invalidateQueries({ queryKey: qk.sessions(subjectId) });
    },
    [qc, subjectId],
  );

  return (
    <Layout wide>
      <div className="mx-auto space-y-5">
        <PageHeader
          icon={<QrCode size={18} className="text-primary-600 mt-1" />}
          title="Kreiranje QR koda"
          subtitle={`QR kod važi ${parseInt(import.meta.env.VITE_QR_EXPIRY ?? "300") / 60} minuta · Token se periodicno menja`}
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Generišite QR kod za odredeni termin — studenti ga skeniraju kamerom da evidentiraju prisustvo. Token se
            automatski menja radi bezbednosti i važi ograniceno vreme.
          </p>
        </div>

        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <p className="text-sm mb-1">Predmet</p>
              <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" />
            </div>
            <div>
              <p className="text-sm mb-1">Tip termina</p>
              <select
                className="input-field w-full"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as SessionType)}
              >
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-sm mb-1">Broj termina</p>
              <input
                type="number" min="1" className="input-field w-full" placeholder="npr. 1, 2, 3..."
                value={sessionNumber}
                onChange={(e) => setSessionNumber(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
              />
            </div>
            <div>
              <Button variant="primary" fullWidth onClick={handleGenerate} disabled={!subjectId} loading={loading} icon={<QrCode size={15} />} size="lg">
                {loading ? "Kreiranje..." : "Kreiranje QR koda"}
              </Button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg flex items-center gap-2" style={{ animation: "var(--animate-shake)" }}>
              <Alert size={13} className="text-red-500 shrink-0" /> {error}
            </p>
          )}
        </div>

        {subjectId && loadingActive && (
          <div className="space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <Skeleton className="h-3 w-36" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[0, 1].map(i => (
                <div key={i} className="card flex flex-col items-center gap-4 py-8">
                  <Skeleton className="h-48 w-48 rounded-xl" />
                  <Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loadingActive && sortedActiveQRs.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider px-1">
              Aktivni QR kodovi ({sortedActiveQRs.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedActiveQRs.map((q) => (
                <RollingQRCard
                  key={q.sessionId}
                  initial={q}
                  subjectId={subjectId!}
                  sessionType={q.sessionType as SessionType}
                  onRotated={handleRotated}
                  onInvalidated={handleInvalidated}
                />
              ))}
            </div>
          </div>
        )}

        {subjectId && !loadingActive && sortedActiveQRs.length === 0 && (
          <div className="card text-center py-8">
            <QrCode size={40} className="mx-auto mb-3 text-primary-700 opacity-70" />
            <p className="text-sm">Nema aktivnih QR kodova</p>
            <p className="text-xs mt-1">Potrebno je kreirati novi kod</p>
          </div>
        )}
      </div>
    </Layout>
  );
}