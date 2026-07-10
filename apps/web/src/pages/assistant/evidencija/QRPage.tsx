// Assistant page that generates and displays a session check-in QR code.
import { useState, useCallback, useMemo } from "react";
import { env } from "../../../lib/env";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useActiveSessions } from "../../../features/attendance";
import { qk } from "../../../shared/queryKeys";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { sessionService } from "../../../features/attendance";
import { Skeleton } from "@tapizlabs/ui";
import { QRGenerateResponse } from "../../../shared/models/QRGenerateResponse";
import { QrCode } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { RollingQRCard } from "../../../features/attendance";
import { SESSION_TYPES, type SessionType } from "../../../shared/models/Session";
import { InfoBanner } from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { useApiError } from "../../../shared/hooks/useApiError";

export default function QRPage() {
  const { t } = useTranslation("attendance");
  const qc = useQueryClient();
  const { resolveApiError } = useApiError();
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [sessionType, setSessionType]     = useState<SessionType>("Računarske vežbe");
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const { data: rawSubjects = [], isLoading: loadingSubjects } = useMySubjects();
  const subjects = useMemo(
    () => [...rawSubjects].filter((subject) => subject.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  const effectiveSubjectId = subjectId ?? subjects[0]?.id ?? null;

  const { data: activeQRs = [], isLoading: loadingActive } = useActiveSessions(effectiveSubjectId);

  // Stable sort by sessionId to prevent reordering on re-renders
  const sortedActiveQRs = useMemo(() => {
    return [...activeQRs].sort((a, b) => a.sessionId - b.sessionId);
  }, [activeQRs]);

  const handleGenerate = async () => {
    // Creation requires an EXPLICIT subject pick — no silent fallback to the
    // first subject while the select still shows the placeholder.
    if (!subjectId || !subjects.some((s) => s.id === subjectId)) {
      setError(t("qr.page.errNoSubject"));
      return;
    }
    const num = parseInt(sessionNumber);
    if (!sessionNumber || isNaN(num) || num < 1) { setError(t("qr.page.errInvalidNumber")); return; }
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
      setError(resolveApiError(e, t("qr.page.errGenerate")));
    } finally { setLoading(false); }
  };

  const handleRotated = useCallback(
    (next: QRGenerateResponse) => {
      if (!effectiveSubjectId) return;
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(effectiveSubjectId), (prev = []) => [
        ...prev.filter((q) => q.sessionId !== next.sessionId),
        next,
      ]);
    },
    [qc, effectiveSubjectId],
  );

  const handleInvalidated = useCallback(
    (sessionId: number) => {
      if (!effectiveSubjectId) return;
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(effectiveSubjectId), (prev = []) =>
        prev.filter((q) => q.sessionId !== sessionId),
      );
      qc.invalidateQueries({ queryKey: qk.sessions(effectiveSubjectId) });
    },
    [qc, effectiveSubjectId],
  );

  return (
    <Layout wide>
      <div className="mx-auto space-y-5">
        <PageHeader
          icon={<QrCode size={18} className="text-primary-300 mt-1" />}
          title={t("qr.page.title")}
          subtitle={t("qr.page.subtitle", { minutes: parseInt(env.qrExpirySeconds ?? "300") / 60 })}
        />

        <InfoBanner text={t("qr.page.info")} />

        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <p className="text-sm mb-1">{t("qr.page.subjectLabel")}</p>
              {loadingSubjects ? (
                <Skeleton className="h-11 w-full" />
              ) : (
                <select
                  className="input-field w-full"
                  value={subjectId ?? ""}
                  onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="" disabled>
                    {t("qr.page.subjectLabel")}
                  </option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} {subject.academicYear}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <p className="text-sm mb-1">{t("qr.page.typeLabel")}</p>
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
              <p className="text-sm mb-1">{t("qr.page.numberLabel")}</p>
              <input
                type="number" min="1" className="input-field w-full" placeholder={t("qr.page.numberPlaceholder")}
                value={sessionNumber}
                onChange={(e) => setSessionNumber(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
              />
            </div>
            <div>
              <Button variant="primary" fullWidth onClick={handleGenerate} disabled={subjects.length === 0} loading={loading} icon={<QrCode size={15} />} size="lg">
                {loading ? t("qr.page.creating") : t("qr.page.createBtn")}
              </Button>
            </div>
          </div>

          <FormError message={error ?? ""} />
        </div>

        {effectiveSubjectId && loadingActive && (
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
            <p className="text-[12px] font-semibold text-txt-3 px-1">
              {t("qr.page.activeQRs", { count: sortedActiveQRs.length })}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedActiveQRs.map((q) => (
                <RollingQRCard
                  key={q.sessionId}
                  initial={q}
                  subjectId={effectiveSubjectId!}
                  sessionType={q.sessionType as SessionType}
                  onRotated={handleRotated}
                  onInvalidated={handleInvalidated}
                />
              ))}
            </div>
          </div>
        )}

        {effectiveSubjectId && !loadingActive && sortedActiveQRs.length === 0 && (
          <div className="card text-center py-8">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-tint-lavender text-primary-300"><QrCode size={22} /></span>
            <p className="text-sm">{t("qr.page.noActiveQRs")}</p>
            <p className="text-xs mt-1">{t("qr.page.noActiveQRsHint")}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}



