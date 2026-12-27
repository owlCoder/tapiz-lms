// Staff page for taking attendance: the code on the screen, who has arrived, and the card scanner.
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button, EmptyState, Plus, QrCode, Scan, Select } from "@tapizlabs/ui";
import {
  ArrivalsList, CardScanDialog, NewSessionDialog, RollingQRCard,
  useActiveSessions, useSessions, type RecordedScan,
} from "../../../features/attendance";
import { sessionOptionDetails } from "../../../features/attendance/sessionOptionLabel";
import { NoSubjectsState, useMySubjects } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { QRGenerateResponse } from "../../../shared/models/QRGenerateResponse";
import type { SessionType } from "../../../shared/models/Session";
import { qk } from "../../../shared/queryKeys";
import { useSubjectSwitcher } from "../../../shared/subject-switcher/useSubjectSwitcher";

export default function QRPage() {
  const { t } = useNamespace("attendance");
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [recorded, setRecorded] = useState<{ sessionId: number; scans: RecordedScan[] }>({ sessionId: 0, scans: [] });
  const { data: rawSubjects = [], isLoading: loadingSubjects } = useMySubjects();
  const subjects = useMemo(
    () => rawSubjects.filter((subject) => subject.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  const subject = subjects.find((item) => item.id === subjectId) ?? subjects[0] ?? null;
  const currentId = subject?.id ?? null;
  useSubjectSwitcher(subjects, currentId, (next) => { setSubjectId(next); setChosenId(null); });

  const { data: sessions = [], isLoading: loadingSessions } = useSessions(currentId);
  const { data: codes = [] } = useActiveSessions(currentId);
  const newest = useMemo(
    () => [...sessions].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [sessions],
  );
  // The session being taken now: the newest with a live code, otherwise simply the newest.
  const session = newest.find((item) => item.id === chosenId)
    ?? newest.find((item) => codes.some((code) => code.sessionId === item.id))
    ?? newest[0] ?? null;
  const code = codes.find((item) => item.sessionId === session?.id) ?? null;
  const typeName = (type: string) => t(`sessionTypes.${type}`, { defaultValue: type });
  const scanning = searchParams.has("scan") && session !== null;

  const showScanner = (show: boolean) => setSearchParams((current) => {
    if (show) current.set("scan", "1");
    else current.delete("scan");
    return current;
  }, { replace: true });

  const created = async (forSubjectId: number, sessionId: number) => {
    await qc.invalidateQueries({ queryKey: qk.sessions(forSubjectId) });
    await qc.invalidateQueries({ queryKey: qk.sessionsActive(forSubjectId) });
    setChosenId(sessionId);
    setCreating(false);
  };

  const rotated = useCallback((next: QRGenerateResponse) => {
    if (!currentId) return;
    qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(currentId), (previous = []) => [
      ...previous.filter((item) => item.sessionId !== next.sessionId), next,
    ]);
  }, [qc, currentId]);

  const revoked = useCallback((sessionId: number) => {
    if (!currentId) return;
    qc.setQueryData<QRGenerateResponse[]>(qk.sessionsActive(currentId), (previous = []) => previous.filter((item) => item.sessionId !== sessionId));
    void qc.invalidateQueries({ queryKey: qk.sessions(currentId) });
  }, [qc, currentId]);

  if (loadingSubjects) return <PageLoadingState />;

  const newSession = <Button variant="primary" icon={<Plus size={16} />} onClick={() => setCreating(true)}>{t("checkIn.newSession")}</Button>;
  const card = "rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

  return (
    <div className="w-full space-y-3">
      {/* The subject is chosen in the top bar; attendance must not go to the wrong one. */}
      <ScreenTitle title={t("checkIn.title")} subtitle={subject ? `${subject.name} · ${subject.academicYear}` : undefined}>
        {subject && session && <>
          <div className="w-full sm:w-80"><Select value={session.id} aria-label={t("scanStudents.page.sessionLabel")} onChange={(event) => setChosenId(Number(event.target.value))}>
            {newest.map((item) => (
              <option key={item.id} value={item.id}>{typeName(item.sessionType)} #{item.sessionNumber} · {sessionOptionDetails(item)}</option>
            ))}
          </Select></div>
          <Button variant="secondary" icon={<Scan size={16} />} onClick={() => showScanner(true)}>{t("checkIn.scanCards")}</Button>
          {newSession}
        </>}
      </ScreenTitle>

      {!subject ? <NoSubjectsState /> : loadingSessions ? <PageLoadingState /> : !session ? (
        <EmptyState size="large" icon={<QrCode />} title={t("checkIn.noSessions")} description={t("checkIn.noSessionsBody")} action={newSession} />
      ) : (
        <div className="grid gap-3 lg:h-[calc(100dvh-11.5rem)] lg:min-h-128 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div data-help="code" className="min-h-128 lg:min-h-0">
            {code ? (
              <RollingQRCard
                key={code.sessionId}
                initial={code}
                subjectId={subject.id}
                sessionType={code.sessionType as SessionType}
                onRotated={rotated}
                onInvalidated={revoked}
              />
            ) : (
              <div className={`flex h-full items-center justify-center ${card}`}>
                <EmptyState size="compact" surface={false} icon={<QrCode />} title={t("checkIn.closed")} description={t("checkIn.closedBody")} action={newSession} />
              </div>
            )}
          </div>
          <div data-help="arrived" className={`flex max-h-128 min-h-0 flex-col overflow-hidden lg:max-h-none ${card}`}>
            <ArrivalsList key={session.id} sessionId={session.id} recent={recorded.sessionId === session.id ? recorded.scans : []} />
          </div>
        </div>
      )}

      {creating && subject && <NewSessionDialog subjectId={subject.id} sessions={sessions} onClose={() => setCreating(false)} onCreated={created} />}
      {scanning && subject && (
        <CardScanDialog
          key={session.id}
          subjectId={subject.id}
          sessionId={session.id}
          sessionLabel={`${subject.name} · ${typeName(session.sessionType)} #${session.sessionNumber}`}
          onRecorded={(scan) => setRecorded((previous) => ({
            sessionId: session.id,
            scans: [scan, ...(previous.sessionId === session.id ? previous.scans : []).filter((row) => row.student.id !== scan.student.id)],
          }))}
          onClose={() => showScanner(false)}
        />
      )}
    </div>
  );
}
