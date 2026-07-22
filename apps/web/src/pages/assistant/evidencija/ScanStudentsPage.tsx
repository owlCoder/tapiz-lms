// Assistant page for scanning students' personal "Moj QR" codes to record attendance.
// Complements the projected session QR: the assistant picks a session, then scans
// students one by one with the device camera.
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { attendanceService, useSessions } from "../../../features/attendance";
import { useMySubjects } from "../../../features/subjects";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import {
  Button,
  Check,
  CheckCircle,
  InfoBanner,
  QrCode,
  Scan,
  Select,
  Skeleton,
  Surface,
  UserCheck,
  X,
} from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { useApiError } from "../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../utils/readQRFrame";

// Ignore repeat reads of the same QR payload for this long (student still holding the phone up).
const REPEAT_SCAN_COOLDOWN_MS = 4000;
// Pause between an accepted scan and the next camera read, so the feedback is visible.
const NEXT_SCAN_DELAY_MS = 1200;
const SCAN_STEP_ICONS = [Scan, QrCode, CheckCircle] as const;

interface ScanFeedEntry {
  id: number;
  status: "success" | "error";
  label: string;
}

export default function ScanStudentsPage() {
  const { t } = useTranslation("attendance");
  const qc = useQueryClient();
  const { resolveApiError } = useApiError();

  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [feed, setFeed] = useState<ScanFeedEntry[]>([]);
  const [successCount, setSuccessCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastScanRef = useRef<{ text: string; at: number } | null>(null);
  const feedIdRef = useRef(0);

  const { data: rawSubjects = [], isLoading: loadingSubjects } = useMySubjects();
  const subjects = useMemo(
    () => [...rawSubjects].filter((s) => s.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );
  const effectiveSubjectId = subjectId ?? subjects[0]?.id ?? null;

  const { data: sessions = [], isLoading: loadingSessions } = useSessions(effectiveSubjectId);
  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [sessions],
  );
  const effectiveSessionId = sessionId ?? sortedSessions[0]?.id ?? null;

  const stopCamera = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (resumeTimeoutRef.current !== null) clearTimeout(resumeTimeoutRef.current);
    rafRef.current = null;
    resumeTimeoutRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const pushFeed = (status: ScanFeedEntry["status"], label: string) => {
    feedIdRef.current += 1;
    setFeed((prev) => [{ id: feedIdRef.current, status, label }, ...prev].slice(0, 8));
  };

  const handleDecoded = async (text: string, forSessionId: number) => {
    const last = lastScanRef.current;
    if (last && last.text === text && Date.now() - last.at < REPEAT_SCAN_COOLDOWN_MS) return false;
    lastScanRef.current = { text, at: Date.now() };
    try {
      const res = await attendanceService.scanStudent(forSessionId, text);
      const { student } = res.data;
      setSuccessCount((c) => c + 1);
      pushFeed("success", `${student.firstName} ${student.lastName}`);
      qc.invalidateQueries({ queryKey: qk.attendanceBySession(forSessionId) });
    } catch (e: unknown) {
      pushFeed("error", resolveApiError(e, t("scanStudents.scanFailed")));
    }
    return true;
  };

  const startScan = async () => {
    if (!effectiveSessionId) return;
    setCameraError(false);
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        // The stream is gone once the user stops scanning - end the loop quietly.
        if (!streamRef.current) return;
        const result = await readQRFrame(video, canvasRef.current!);
        if (result) {
          const accepted = await handleDecoded(result, effectiveSessionId);
          if (accepted) {
            // Brief pause so the result is readable before the next scan.
            resumeTimeoutRef.current = setTimeout(() => {
              resumeTimeoutRef.current = null;
              if (!streamRef.current) return;
              rafRef.current = requestAnimationFrame(() => { void tick(); });
            }, NEXT_SCAN_DELAY_MS);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch {
      stopCamera();
      setCameraError(true);
    }
  };

  useEffect(() => () => stopCamera(), []);

  // Switching subject/session mid-scan would record against the wrong session - stop first.
  const handleSubjectChange = (next: number | null) => {
    stopCamera();
    setSubjectId(next);
    setSessionId(null);
  };
  const handleSessionChange = (next: number | null) => {
    stopCamera();
    setSessionId(next);
  };

  return (
      <div className="flex w-full flex-col gap-6 px-2 py-6">
        <PageHeader
          icon={<Scan size={18} />}
          title={t("scanStudents.page.title")}
          subtitle={t("scanStudents.page.subtitle")}
          aside={<InfoBanner text={t("scanStudents.page.info")} />}
        />

        <Surface radius="xl" padding="md" className="relative overflow-hidden animate-fade-in-up">
          <Scan aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 size-36 rotate-12 text-primary-300 opacity-[0.045]" />
          <div className="relative grid grid-cols-1 items-end gap-4 md:grid-cols-3">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-txt-2">{t("qr.page.subjectLabel")}</span>
              {loadingSubjects ? (
                <Skeleton className="h-10 w-full rounded-xl" />
              ) : (
                <Select
                  className="w-full"
                  value={effectiveSubjectId ?? ""}
                  onChange={(event) => handleSubjectChange(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="" disabled>
                    {t("qr.page.subjectLabel")}
                  </option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} {subject.academicYear}
                    </option>
                  ))}
                </Select>
              )}
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-txt-2">{t("scanStudents.page.sessionLabel")}</span>
              {loadingSessions ? (
                <Skeleton className="h-10 w-full rounded-xl" />
              ) : (
                <Select
                  className="w-full"
                  value={effectiveSessionId ?? ""}
                  onChange={(event) => handleSessionChange(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="" disabled>
                    {t("scanStudents.page.sessionLabel")}
                  </option>
                  {sortedSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.sessionType} #{session.sessionNumber}
                    </option>
                  ))}
                </Select>
              )}
            </label>
            <div>
              {!scanning ? (
                <Button
                  variant="primary"
                  fullWidth
                  size="md"
                  onClick={() => void startScan()}
                  disabled={!effectiveSessionId}
                  icon={<Scan size={15} />}
                >
                  {t("scanStudents.page.startBtn")}
                </Button>
              ) : (
                <Button variant="secondary" fullWidth size="md" onClick={stopCamera} icon={<X size={15} />}>
                  {t("scanStudents.page.stopBtn")}
                </Button>
              )}
            </div>
          </div>

          {effectiveSubjectId && !loadingSessions && sortedSessions.length === 0 && (
            <p className="relative mt-3 text-sm text-txt-3">{t("scanStudents.page.noSessions")}</p>
          )}
        </Surface>

        <Surface radius="xl" padding="none" className="relative isolate overflow-hidden">
          <QrCode aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-8 size-40 -rotate-12 text-primary-300 opacity-[0.04]" />
          <div className="relative grid min-h-[32rem] grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
            <div className="relative min-h-[28rem] overflow-hidden bg-ink-100/55 lg:min-h-[32rem]">
              <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />

              {!scanning ? (
                <div className="absolute inset-0 flex items-center justify-center px-6">
                  <div className="max-w-md text-center animate-fade-in">
                    <span className={`mx-auto mb-4 grid size-16 place-items-center rounded-2xl border ${cameraError ? "border-warn/25 bg-warn/8 text-warn" : "border-primary-300/20 bg-primary-300/8 text-primary-300"}`}>
                      <Scan size={25} />
                    </span>
                    <h2 className="font-display text-lg font-semibold text-txt-1">
                      {cameraError ? t("scanStudents.page.cameraError") : t("scanStudents.page.cameraIdle")}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-txt-3">{t("scanStudents.page.cameraHint")}</p>
                  </div>
                </div>
              ) : null}

              {scanning ? (
                <div className="pointer-events-none absolute inset-0 bg-black/10">
                  <div className="absolute inset-[12%] rounded-2xl border border-white/30 shadow-[0_0_0_999px_rgba(0,0,0,0.18)]">
                    <div className="absolute left-0 top-0 size-10 rounded-tl-xl border-l-4 border-t-4 border-primary-300" />
                    <div className="absolute right-0 top-0 size-10 rounded-tr-xl border-r-4 border-t-4 border-primary-300" />
                    <div className="absolute bottom-0 left-0 size-10 rounded-bl-xl border-b-4 border-l-4 border-primary-300" />
                    <div className="absolute bottom-0 right-0 size-10 rounded-br-xl border-b-4 border-r-4 border-primary-300" />
                    <span className="absolute left-5 right-5 top-1/2 h-0.5 bg-primary-300/75 shadow-[0_0_14px_rgba(96,165,250,0.7)]" />
                  </div>
                </div>
              ) : null}
            </div>

            <aside className="flex min-w-0 flex-col border-t border-border/55 bg-ink-200/62 p-5 lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300"><UserCheck size={17} /></span>
                  <h2 className="font-display text-base font-semibold text-txt-1">{t("scanStudents.page.feedTitle")}</h2>
                </div>
                <span className="rounded-lg border border-primary-300/16 bg-primary-300/7 px-2.5 py-1 text-xs font-semibold tabular-nums text-primary-300">
                  {t("scanStudents.page.scannedCount", { count: successCount })}
                </span>
              </div>

              <div className="mt-4 grid gap-2">
                {SCAN_STEP_ICONS.map((StepIcon, index) => (
                  <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/38 px-3 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/8 text-primary-300"><StepIcon size={14} /></span>
                    <span className="text-xs font-medium text-txt-2">{t(`scanStudents.page.steps.${index + 1}`)}</span>
                    <span className="ml-auto text-[11px] tabular-nums text-txt-4">0{index + 1}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
                {feed.length === 0 ? (
                  <div className="flex h-full min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border/65 bg-ink-100/25 px-5 text-center">
                    <QrCode size={20} className="text-primary-300" />
                    <p className="mt-2 text-sm text-txt-3">{t("scanStudents.page.feedEmpty")}</p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {feed.map((entry) => (
                      <li key={entry.id} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/38 px-3 py-2.5 text-sm">
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${entry.status === "success" ? "bg-good/10 text-good" : "bg-warn/10 text-warn"}`}>
                          {entry.status === "success" ? <Check size={14} /> : <X size={14} />}
                        </span>
                        <span className={entry.status === "success" ? "text-txt-1" : "text-txt-2"}>{entry.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </Surface>
      </div>
  );
}
