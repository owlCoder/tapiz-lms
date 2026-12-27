import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { getApiErrorCode, useApiError } from "../../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../../utils/readQRFrame";
import { primeScanAudio, readScanSoundPref, signalScanResult, writeScanSoundPref } from "./scanFeedback";
import type { RecordedScan } from "./ArrivalsList";

export interface ScanFeedEntry {
  id: number;
  status: "success" | "duplicate" | "error";
  label: string;
}

// Ignore repeat reads of the same QR payload for this long (student still holding the phone up).
const REPEAT_SCAN_COOLDOWN_MS = 4000;
// Pause between an accepted scan and the next camera read, so the feedback is visible.
const NEXT_SCAN_DELAY_MS = 1200;
// How long the result stays over the camera image.
const RESULT_VISIBLE_MS = 2200;

/** Reads students' own codes one after another and records them in one session. */
export function useCardScanner(subjectId: number, sessionId: number, onRecorded: (scan: RecordedScan) => void) {
  const { t } = useTranslation("attendance");
  const qc = useQueryClient();
  const { resolveApiError } = useApiError();
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [result, setResult] = useState<ScanFeedEntry | null>(null);
  const [soundOn, setSoundOn] = useState(readScanSoundPref);
  // The scan loop keeps the callbacks from when it started, so it reads the setting from a ref.
  const soundOnRef = useRef(soundOn);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const resumeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRef = useRef<{ text: string; at: number } | null>(null);
  const generationRef = useRef(0);
  const feedIdRef = useRef(0);

  const release = () => {
    generationRef.current += 1;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (resumeRef.current !== null) clearTimeout(resumeRef.current);
    resumeRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const show = (status: ScanFeedEntry["status"], label: string) => {
    feedIdRef.current += 1;
    setResult({ id: feedIdRef.current, status, label });
    signalScanResult(status === "error" ? "error" : "success", soundOnRef.current);
    if (resultRef.current !== null) clearTimeout(resultRef.current);
    resultRef.current = setTimeout(() => setResult(null), RESULT_VISIBLE_MS);
  };

  /** True when the read counts and the camera should pause before the next one. */
  const record = async (text: string, generation: number) => {
    const last = lastRef.current;
    if (last && last.text === text && Date.now() - last.at < REPEAT_SCAN_COOLDOWN_MS) return false;
    lastRef.current = { text, at: Date.now() };
    try {
      const response = await attendanceService.scanStudent(sessionId, text);
      if (generationRef.current !== generation) return false;
      const { student, recordedAt } = response.data;
      onRecorded({ student, recordedAt, receivedAt: Date.now() });
      show("success", `${student.firstName} ${student.lastName}`);
      void qc.invalidateQueries({ queryKey: qk.attendanceBySession(sessionId) });
      void qc.invalidateQueries({ queryKey: ["attendances", subjectId] });
      void qc.invalidateQueries({ queryKey: qk.attendanceSessionRoster(sessionId) });
    } catch (e: unknown) {
      if (generationRef.current !== generation) return false;
      show(getApiErrorCode(e) === "ATTENDANCE_ALREADY_RECORDED" ? "duplicate" : "error", resolveApiError(e, t("scanStudents.scanFailed")));
      void qc.invalidateQueries({ queryKey: qk.attendanceSessionRoster(sessionId) });
    }
    return true;
  };

  const start = async () => {
    release();
    const generation = generationRef.current;
    const stale = () => generationRef.current !== generation;
    setCameraError(false);
    setScanning(true);
    primeScanAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (stale()) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        if (!streamRef.current || stale()) return;
        const text = await readQRFrame(video, canvasRef.current!);
        if (stale()) return;
        if (text && await record(text, generation)) {
          resumeRef.current = setTimeout(() => {
            resumeRef.current = null;
            if (!streamRef.current || stale()) return;
            rafRef.current = requestAnimationFrame(() => { void tick(); });
          }, NEXT_SCAN_DELAY_MS);
          return;
        }
        rafRef.current = requestAnimationFrame(() => { void tick(); });
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch {
      if (stale()) return;
      release();
      setScanning(false);
      setCameraError(true);
    }
  };

  const stop = () => {
    release();
    setScanning(false);
  };

  useEffect(() => () => {
    release();
    if (resultRef.current !== null) clearTimeout(resultRef.current);
  }, []);

  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    writeScanSoundPref(next);
    setSoundOn(next);
  };

  return { scanning, cameraError, result, soundOn, toggleSound, videoRef, canvasRef, start, stop };
}
