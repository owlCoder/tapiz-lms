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
  Surface,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from "@tapizlabs/ui";
import { primeScanAudio, readScanSoundPref, signalScanResult, writeScanSoundPref } from "./scan/scanFeedback";
import { qk } from "../../../shared/queryKeys";
import { getApiErrorCode, useApiError } from "../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../utils/readQRFrame";
import { ScanSessionCreate } from "./scan/ScanSessionCreate";
import { ScanRoster, type RecordedScan } from "./scan/ScanRoster";
import { sessionOptionDetails } from "../../../features/attendance/sessionOptionLabel";

// Ignore repeat reads of the same QR payload for this long (student still holding the phone up).
const REPEAT_SCAN_COOLDOWN_MS = 4000;
// Pause between an accepted scan and the next camera read, so the feedback is visible.
const NEXT_SCAN_DELAY_MS = 1200;
// How long the result stays over the camera image.
const RESULT_VISIBLE_MS = 2200;
const SCAN_STEP_ICONS = [Scan, QrCode, CheckCircle] as const;

interface ScanFeedEntry {
  id: number;
  status: "success" | "duplicate" | "error";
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
  const [recorded, setRecorded] = useState<RecordedScan[]>([]);
  const generationRef = useRef(0);
  const subjectRef = useRef<number | null>(null);
  // Latest result shown over the camera image: on a phone the feed list sits below the fold.
  const [lastResult, setLastResult] = useState<ScanFeedEntry | null>(null);
  const [soundOn, setSoundOn] = useState(readScanSoundPref);
  // The scan loop keeps the callbacks from when it started, so it reads the setting from a ref.
  const soundOnRef = useRef(soundOn);
  const resultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);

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
  useEffect(() => { subjectRef.current = effectiveSubjectId; }, [effectiveSubjectId]);

  const stopCamera = () => {
    generationRef.current += 1;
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
    const entry = { id: feedIdRef.current, status, label };
    setLastResult(entry);
    signalScanResult(status === "error" ? "error" : "success", soundOnRef.current);
    if (resultTimeoutRef.current !== null) clearTimeout(resultTimeoutRef.current);
    resultTimeoutRef.current = setTimeout(() => setLastResult(null), RESULT_VISIBLE_MS);
  };

  const handleDecoded = async (text: string, forSessionId: number, generation: number) => {
    if (generationRef.current !== generation) return false;
    const last = lastScanRef.current;
    if (last && last.text === text && Date.now() - last.at < REPEAT_SCAN_COOLDOWN_MS) return false;
    lastScanRef.current = { text, at: Date.now() };
    try {
      const res = await attendanceService.scanStudent(forSessionId, text);
      if (generationRef.current !== generation) return false;
      const { student, recordedAt } = res.data;
      setRecorded(previous => [{ student, recordedAt, receivedAt: Date.now() }, ...previous.filter(row => row.student.id !== student.id)]);
      pushFeed("success", `${student.firstName} ${student.lastName}`);
      qc.invalidateQueries({ queryKey: qk.attendanceBySession(forSessionId) });
      qc.invalidateQueries({ queryKey: ["attendances", effectiveSubjectId] });
      qc.invalidateQueries({ queryKey: qk.attendanceSessionRoster(forSessionId) });
    } catch (e: unknown) {
      if (generationRef.current !== generation) return false;
      pushFeed(getApiErrorCode(e) === "ATTENDANCE_ALREADY_RECORDED" ? "duplicate" : "error", resolveApiError(e, t("scanStudents.scanFailed")));
      void qc.invalidateQueries({ queryKey: qk.attendanceSessionRoster(forSessionId) });
    }
    return true;
  };

  const startScan = async () => {
    if (!effectiveSessionId) return;
    const generation = ++generationRef.current;
    setCameraError(false);
    setScanning(true);
    primeScanAudio();
    // On a phone the controls sit above the camera; bring the viewfinder into view.
    cameraRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (generationRef.current !== generation) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        // The stream is gone once the user stops scanning - end the loop quietly.
        if (!streamRef.current || generationRef.current !== generation) return;
        const result = await readQRFrame(video, canvasRef.current!);
        if (generationRef.current !== generation) return;
        if (result) {
          const accepted = await handleDecoded(result, effectiveSessionId, generation);
          if (accepted) {
            // Brief pause so the result is readable before the next scan.
            resumeTimeoutRef.current = setTimeout(() => {
              resumeTimeoutRef.current = null;
              if (!streamRef.current || generationRef.current !== generation) return;
              rafRef.current = requestAnimationFrame(() => { void tick(); });
            }, NEXT_SCAN_DELAY_MS);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch {
      if (generationRef.current !== generation) return;
      stopCamera();
      setCameraError(true);
    }
  };

  useEffect(() => () => {
    stopCamera();
    if (resultTimeoutRef.current !== null) clearTimeout(resultTimeoutRef.current);
  }, []);

  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    writeScanSoundPref(next);
    setSoundOn(next);
  };

  // Switching subject/session mid-scan would record against the wrong session - stop first.
  const handleSubjectChange = (next: number | null) => {
    stopCamera();
    setSubjectId(next);
    setSessionId(null);
    setRecorded([]); setLastResult(null); lastScanRef.current = null;
  };
  const handleSessionChange = (next: number | null) => {
    stopCamera();
    setSessionId(next);
    setRecorded([]); setLastResult(null); lastScanRef.current = null;
  };

  return (
      <div className="w-full space-y-5">
        <PageHeader
          icon={<Scan size={18} />}
          title={t("scanStudents.page.title")}
          subtitle={t("scanStudents.page.subtitle")}
          aside={<InfoBanner text={t("scanStudents.page.info")} />}
        />

        <Surface radius="xl" padding="md" className="relative overflow-hidden animate-fade-in-up">
          <Scan aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 size-36 rotate-12 tapiz-glyph-soft" />
          <div className="relative grid grid-cols-1 items-end gap-4 md:grid-cols-3">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-txt-2">{t("qr.page.subjectLabel")}</span>
              {/* A field waits by staying a disabled field: swapping in the page
                  loader here would collapse the form's layout mid-load. */}
              <Select
                className="w-full"
                disabled={loadingSubjects}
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
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-txt-2">{t("scanStudents.page.sessionLabel")}</span>
              <Select
                className="w-full"
                disabled={loadingSessions}
                value={effectiveSessionId ?? ""}
                onChange={(event) => handleSessionChange(event.target.value ? Number(event.target.value) : null)}
              >
                <option value="" disabled>
                  {t("scanStudents.page.sessionLabel")}
                </option>
                {sortedSessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {t(`sessionTypes.${session.sessionType}`, { defaultValue: session.sessionType })} #{session.sessionNumber} · {sessionOptionDetails(session)}
                  </option>
                ))}
              </Select>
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

          {effectiveSubjectId && <ScanSessionCreate key={effectiveSubjectId} subjectId={effectiveSubjectId} sessions={sessions} onBeforeCreate={stopCamera}
            onCreated={async (forSubjectId, createdSessionId) => {
              await qc.invalidateQueries({ queryKey: qk.sessions(forSubjectId) });
              await qc.invalidateQueries({ queryKey: qk.sessionsActive(forSubjectId) });
              if (subjectRef.current === forSubjectId) handleSessionChange(createdSessionId);
            }} />}
          {effectiveSubjectId && !loadingSessions && sortedSessions.length === 0 && (
            <p className="relative mt-3 text-sm text-txt-3">{t("scanStudents.page.noSessions")}</p>
          )}
        </Surface>

        <Surface radius="xl" padding="none" className="relative isolate overflow-hidden">
          <QrCode aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-8 size-40 -rotate-12 tapiz-glyph-soft" />
          <div className="relative grid min-h-128 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
            <div ref={cameraRef} className="relative min-h-112 scroll-mt-20 overflow-hidden sm:scroll-mt-4 bg-ink-100/55 lg:min-h-128">
              <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />

              {!scanning ? (
                <div className="absolute inset-0 flex items-center justify-center px-6">
                  <div className="max-w-md text-center animate-fade-in">
                    <span className={`mx-auto mb-4 grid size-16 place-items-center rounded-2xl border ${cameraError ? "border-warn/25 bg-warn/8 text-warn" : "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"}`}>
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
                  <div
                    className={`absolute inset-[12%] rounded-2xl border shadow-[0_0_0_999px_rgba(0,0,0,0.18)] transition-colors duration-200 ${
                      lastResult && lastResult.status !== "error" ? "border-good" : lastResult?.status === "error" ? "border-warn" : "border-white/30"
                    }`}
                  >
                    {(["left-0 top-0 rounded-tl-xl border-l-4 border-t-4", "right-0 top-0 rounded-tr-xl border-r-4 border-t-4", "bottom-0 left-0 rounded-bl-xl border-b-4 border-l-4", "bottom-0 right-0 rounded-br-xl border-b-4 border-r-4"] as const).map((corner) => (
                      <div
                        key={corner}
                        className={`absolute size-10 transition-colors duration-200 ${corner} ${
                          lastResult && lastResult.status !== "error" ? "border-good" : lastResult?.status === "error" ? "border-warn" : "border-white"
                        }`}
                      />
                    ))}
                    {!lastResult ? <span className="absolute left-5 right-5 top-1/2 h-0.5 bg-white/75 shadow-[0_0_14px_rgba(255,255,255,0.6)]" /> : null}
                  </div>
                </div>
              ) : null}

              {scanning ? (
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-pressed={soundOn}
                  title={soundOn ? t("scanStudents.page.soundOff") : t("scanStudents.page.soundOn")}
                  aria-label={soundOn ? t("scanStudents.page.soundOff") : t("scanStudents.page.soundOn")}
                  className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
                >
                  {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </button>
              ) : null}

              {/* Result over the camera image, announced to screen readers as well. */}
              <div aria-live="assertive" className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
                {scanning && lastResult ? (
                  <div
                    key={lastResult.id}
                    className={`flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-lg animate-scale-in ${
                      lastResult.status !== "error" ? "bg-good" : "bg-warn"
                    }`}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20">
                      {lastResult.status !== "error" ? <Check size={20} /> : <X size={20} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-white/80">
                        {lastResult.status === "duplicate" ? t("scanStudents.page.alreadyRecorded") : lastResult.status === "success" ? t("scanStudents.page.recorded") : t("scanStudents.page.notRecorded")}
                      </span>
                      <span className="block truncate text-base font-semibold">{lastResult.label}</span>
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <aside className="flex min-w-0 flex-col border-t border-border/55 bg-ink-200/62 p-5 lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="tapiz-icon-tile grid size-10 place-items-center rounded-xl"><UserCheck size={17} /></span>
                  <h2 className="font-display text-base font-semibold text-txt-1">{t("scanStudents.page.feedTitle")}</h2>
                </div>

              </div>

              <div className="mt-4 grid gap-2">
                {SCAN_STEP_ICONS.map((StepIcon, index) => (
                  <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/38 px-3 py-2.5">
                    <span className="tapiz-icon-tile grid size-8 shrink-0 place-items-center rounded-lg"><StepIcon size={14} /></span>
                    <span className="text-xs font-medium text-txt-2">{t(`scanStudents.page.steps.${index + 1}`)}</span>
                    <span className="ml-auto text-2xs tabular-nums text-txt-4">0{index + 1}</span>
                  </div>
                ))}
              </div>

              <ScanRoster key={effectiveSessionId} sessionId={effectiveSessionId} recent={recorded} />
            </aside>
          </div>
        </Surface>
      </div>
  );
}
