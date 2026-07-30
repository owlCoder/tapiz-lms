// Assistant page that generates and displays a session check-in QR code.
import { useState, useCallback, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useActiveSessions } from "../../../features/attendance";
import { qk } from "../../../shared/queryKeys";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { ThemedSplitEmptyState } from "@/shared/components/ui/ThemedSplitEmptyState";
import {
  Button,
  BookOpen,
  CheckCircle,
  EmptyState,
  FormError,
  Hash,
  InfoBanner,
  Input,
  QrCode,
  RefreshCw,
  Select,
  Skeleton,
  Surface,
  Users,
} from "@tapizlabs/ui";
import { sessionService } from "../../../features/attendance";
import { QRGenerateResponse } from "../../../shared/models/QRGenerateResponse";
import { RollingQRCard } from "../../../features/attendance";
import { SESSION_TYPES, type SessionType } from "../../../shared/models/Session";
import { useMySubjects } from "../../../features/subjects";
import { useApiError } from "../../../shared/hooks/useApiError";

const QR_SETUP_STEP_ICONS = [BookOpen, Hash, QrCode] as const;
const QR_EMPTY_STEP_ICONS = [RefreshCw, Users, CheckCircle] as const;

export default function QRPage() {
  const { t } = useTranslation("attendance");
  const qc = useQueryClient();
  const { resolveApiError } = useApiError();
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sessionNumber, setSessionNumber] = useState("");
  const [sessionType, setSessionType]     = useState<SessionType>("Računarske vežbe");
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const setupCardRef = useRef<HTMLDivElement>(null);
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
    if (!effectiveSubjectId || !subjects.some((subject) => subject.id === effectiveSubjectId)) {
      setError(t("qr.page.errNoSubject"));
      return;
    }
    const num = parseInt(sessionNumber);
    if (!sessionNumber || isNaN(num) || num < 1) { setError(t("qr.page.errInvalidNumber")); return; }
    setLoading(true); setError(null);
    try {
      const res = await sessionService.generate(effectiveSubjectId, num, sessionType);
      qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(effectiveSubjectId), (prev = []) => {
        const filtered = prev.filter((q) => q.sessionNumber !== num || q.sessionType !== sessionType);
        return [...filtered, res.data];
      });
      qc.invalidateQueries({ queryKey: qk.sessions(effectiveSubjectId) });
      qc.invalidateQueries({ queryKey: qk.sessionsActive(effectiveSubjectId) });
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
      <div className="flex w-full flex-col gap-6 px-2 py-6">
        <PageHeader
          icon={<QrCode size={18} />}
          title={t("qr.page.title")}
          subtitle={t("qr.page.subtitle")}
          aside={<InfoBanner text={t("qr.page.info")} />}
        />

        {loadingSubjects ? (
          <Surface radius="xl" padding="none" className="overflow-hidden">
            <div className="grid min-h-72 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
              <div className="space-y-6 p-6 lg:p-7">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-2xl" />
                  <div className="space-y-2"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-56" /></div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-10 w-full rounded-xl" />)}
                </div>
              </div>
              <div className="space-y-3 border-t border-border/55 bg-ink-200/55 p-5 lg:border-l lg:border-t-0">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-14 w-full rounded-xl" />)}
              </div>
            </div>
          </Surface>
        ) : subjects.length === 0 ? (
          <EmptyState size="large" icon={<QrCode size={24} />} message={t("qr.page.noSubjects")} />
        ) : (
          <div ref={setupCardRef} className="scroll-mt-24">
            <Surface radius="xl" padding="none" className="relative isolate overflow-hidden animate-fade-in-up">
              <QrCode aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-10 -z-10 size-40 -rotate-12 text-primary-300 opacity-[0.045]" />
              <div className="grid min-h-72 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
                <div className="p-6 lg:p-7">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300">
                      <QrCode size={20} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-txt-1">{t("qr.page.setupTitle")}</h2>
                      <p className="mt-1 text-sm text-txt-3">{t("qr.page.setupDescription")}</p>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-txt-2">{t("qr.page.subjectLabel")}</span>
                      <Select
                        className="w-full"
                        value={effectiveSubjectId ?? ""}
                        onChange={(event) => setSubjectId(event.target.value ? Number(event.target.value) : null)}
                      >
                        {subjects.map((subject) => (
                          <option key={subject.id} value={subject.id}>
                            {subject.name} {subject.academicYear}
                          </option>
                        ))}
                      </Select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-txt-2">{t("qr.page.typeLabel")}</span>
                      <Select
                        className="w-full"
                        value={sessionType}
                        onChange={(event) => setSessionType(event.target.value as SessionType)}
                      >
                        {SESSION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                      </Select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-txt-2">{t("qr.page.numberLabel")}</span>
                      <Input
                        id="qr-session-number"
                        type="number"
                        min="1"
                        className="w-full"
                        placeholder={t("qr.page.numberPlaceholder")}
                        value={sessionNumber}
                        onChange={(event) => setSessionNumber(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void handleGenerate();
                        }}
                      />
                    </label>

                    <Button
                      variant="primary"
                      fullWidth
                      size="md"
                      onClick={() => void handleGenerate()}
                      loading={loading}
                      icon={<QrCode size={15} />}
                    >
                      {loading ? t("qr.page.creating") : t("qr.page.createBtn")}
                    </Button>
                  </div>
                  <div className="mt-3"><FormError message={error ?? ""} /></div>
                </div>

                <aside className="relative border-t border-border/55 bg-ink-200/58 p-5 lg:border-l lg:border-t-0">
                  <QrCode aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-32 rotate-12 text-primary-300 opacity-[0.045]" />
                  <h3 className="relative font-display text-sm font-semibold text-txt-1">{t("qr.page.stepsTitle")}</h3>
                  <div className="relative mt-4 grid gap-3">
                    {QR_SETUP_STEP_ICONS.map((StepIcon, index) => (
                      <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/38 px-3 py-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-300/8 text-primary-300">
                          <StepIcon size={15} />
                        </span>
                        <span className="text-sm font-medium text-txt-2">{t(`qr.page.steps.${index + 1}`)}</span>
                        <span className="ml-auto text-xs tabular-nums text-txt-4">0{index + 1}</span>
                      </div>
                    ))}
                  </div>
                </aside>
              </div>
            </Surface>
          </div>
        )}

        {effectiveSubjectId && loadingActive && (
          <div className="space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <Skeleton className="h-3 w-36" />
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {[0, 1].map(i => (
                <Surface key={i} radius="xl" padding="lg" className="flex flex-col items-center gap-4">
                  <Skeleton className="h-48 w-48 rounded-xl" />
                  <Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" />
                </Surface>
              ))}
            </div>
          </div>
        )}

        {!loadingActive && sortedActiveQRs.length > 0 && (
          <section className="space-y-4">
            <h2 className="px-1 text-sm font-semibold text-txt-2">
              {t("qr.page.activeQRs", { count: sortedActiveQRs.length })}
            </h2>
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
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
          </section>
        )}

        {effectiveSubjectId && !loadingActive && sortedActiveQRs.length === 0 && (
          <ThemedSplitEmptyState
            icon={<QrCode size={24} />}
            title={t("qr.page.noActiveQRs")}
            description={t("qr.page.noActiveQRsHint")}
            action={(
              <Button
                variant="primary"
                size="md"
                icon={<QrCode size={15} />}
                onClick={() => {
                  setupCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  const input = document.getElementById("qr-session-number") as HTMLInputElement | null;
                  input?.focus({ preventScroll: true });
                }}
              >
                {t("qr.page.noActiveQRsAction")}
              </Button>
            )}
            aside={(
              <div>
                <h3 className="font-display text-sm font-semibold text-txt-1">{t("qr.page.emptyStepsTitle")}</h3>
                <div className="mt-4 grid gap-3">
                  {QR_EMPTY_STEP_ICONS.map((StepIcon, index) => (
                    <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-200/55 px-3 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-300/8 text-primary-300">
                        <StepIcon size={15} />
                      </span>
                      <span className="text-sm font-medium text-txt-2">{t(`qr.page.emptySteps.${index + 1}`)}</span>
                      <span className="ml-auto text-xs tabular-nums text-txt-4">0{index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          />
        )}
      </div>
  );
}
