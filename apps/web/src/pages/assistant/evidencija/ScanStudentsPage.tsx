// Assistant page for scanning students' personal "Moj QR" codes to record attendance.
// Complements the projected session QR: the assistant picks a session, then scans
// students one by one with the device camera.
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { attendanceService, useSessions } from "../../../features/attendance";
import { useMySubjects } from "../../../features/subjects";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader, InfoBanner, Button, Skeleton, Check, X, Scan } from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { useApiError } from "../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../utils/readQRFrame";

// Ignore repeat reads of the same QR payload for this long (student still holding the phone up).
const REPEAT_SCAN_COOLDOWN_MS = 4000;
// Pause between an accepted scan and the next camera read, so the feedback is visible.
const NEXT_SCAN_DELAY_MS = 1200;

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
    rafRef.current = null;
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
        // The stream is gone once the user stops scanning — end the loop quietly.
        if (!streamRef.current) return;
        const result = await readQRFrame(video, canvasRef.current!);
        if (result) {
          const accepted = await handleDecoded(result, effectiveSessionId);
          if (accepted) {
            // Brief pause so the result is readable before the next scan.
            setTimeout(() => {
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

  // Switching subject/session mid-scan would record against the wrong session — stop first.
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
    <Layout wide>
      <div className="mx-auto space-y-5">
        <PageHeader
          icon={<Scan size={18} className="text-primary-600 mt-1" />}
          title={t("scanStudents.page.title")}
          subtitle={t("scanStudents.page.subtitle")}
        />

        <InfoBanner text={t("scanStudents.page.info")} />

        <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <p className="text-sm mb-1">{t("qr.page.subjectLabel")}</p>
              {loadingSubjects ? (
                <Skeleton className="h-11 w-full" />
              ) : (
                <select
                  className="input-field w-full"
                  value={effectiveSubjectId ?? ""}
                  onChange={(e) => handleSubjectChange(e.target.value ? Number(e.target.value) : null)}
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
              <p className="text-sm mb-1">{t("scanStudents.page.sessionLabel")}</p>
              {loadingSessions ? (
                <Skeleton className="h-11 w-full" />
              ) : (
                <select
                  className="input-field w-full"
                  value={effectiveSessionId ?? ""}
                  onChange={(e) => handleSessionChange(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="" disabled>
                    {t("scanStudents.page.sessionLabel")}
                  </option>
                  {sortedSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.sessionType} #{session.sessionNumber}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              {!scanning ? (
                <Button
                  variant="primary"
                  fullWidth
                  size="lg"
                  onClick={startScan}
                  disabled={!effectiveSessionId}
                  icon={<Scan size={15} />}
                >
                  {t("scanStudents.page.startBtn")}
                </Button>
              ) : (
                <Button variant="secondary" fullWidth size="lg" onClick={stopCamera} icon={<X size={15} />}>
                  {t("scanStudents.page.stopBtn")}
                </Button>
              )}
            </div>
          </div>

          {effectiveSubjectId && !loadingSessions && sortedSessions.length === 0 && (
            <p className="text-sm text-txt-3">{t("scanStudents.page.noSessions")}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-ink-100 shadow-lg">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />

            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center animate-fade-in px-6">
                  <Scan size={48} className="mx-auto mb-2 text-primary-500" />
                  <p className="text-sm text-txt-2">
                    {cameraError ? t("scanStudents.page.cameraError") : t("scanStudents.page.cameraIdle")}
                  </p>
                </div>
              </div>
            )}

            {scanning && (
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-6 border-2 border-white/30 rounded-xl">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-400 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-400 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-400 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-400 rounded-br-lg" />
                </div>
              </div>
            )}
          </div>

          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider">{t("scanStudents.page.feedTitle")}</p>
              <span className="text-xs text-txt-3">{t("scanStudents.page.scannedCount", { count: successCount })}</span>
            </div>
            {feed.length === 0 ? (
              <p className="text-sm text-txt-3">{t("scanStudents.page.feedEmpty")}</p>
            ) : (
              <ul className="space-y-2">
                {feed.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-2 text-sm">
                    {entry.status === "success" ? (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-600">
                        <Check size={12} className="text-white" />
                      </span>
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500">
                        <X size={12} className="text-white" />
                      </span>
                    )}
                    <span className={entry.status === "success" ? "text-txt-1" : "text-txt-2"}>{entry.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
