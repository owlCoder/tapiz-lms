import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { readQRFrame } from "../../../../utils/readQRFrame";
import { parseScanPayload } from "./scanPayload";

export type ScanState = "idle" | "scanning" | "success" | "error";

/** The camera of the student's scan: reads until it finds an attendance code and records it. */
export function useQrScanner() {
  const { t } = useNamespace("misc");
  const queryClient = useQueryClient();
  const { resolveApiError } = useApiError();
  const [state, setState] = useState<ScanState>("idle");
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  // Every start and stop begins a new generation, so a decode or request still in flight from the
  // previous one cannot change the screen.
  const generationRef = useRef(0);

  const release = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    generationRef.current += 1;
    release();
    setState("idle");
  }, [release]);

  const start = async () => {
    generationRef.current += 1;
    release();
    const generation = generationRef.current;
    const stale = () => generationRef.current !== generation;
    setState("scanning");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (stale()) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const tick = async () => {
        if (!streamRef.current || stale()) return;
        const result = await readQRFrame(video, canvasRef.current!);
        if (!streamRef.current || stale()) return;
        const data = result ? parseScanPayload(result) : null;
        if (!data) {
          rafRef.current = requestAnimationFrame(() => { void tick(); });
          return;
        }
        release();
        try {
          const response = await attendanceService.scan(data.sessionId, data.token);
          if (stale()) return;
          void queryClient.invalidateQueries({ queryKey: ["attendances", "my"] });
          void queryClient.invalidateQueries({ queryKey: qk.attendanceMyAll() });
          void queryClient.invalidateQueries({ queryKey: ["sessions", "student"] });
          setState("success");
          setMessage(response.data.message);
        } catch (error: unknown) {
          if (stale()) return;
          setState("error");
          setMessage(resolveApiError(error, t("scan.camera.scanFailed")));
        }
      };
      rafRef.current = requestAnimationFrame(() => { void tick(); });
    } catch {
      if (stale()) return;
      release();
      setState("error");
      setMessage(t("scan.camera.noAccess"));
    }
  };

  useEffect(() => () => { generationRef.current += 1; release(); }, [release]);

  return { state, message, videoRef, canvasRef, start, stop };
}
