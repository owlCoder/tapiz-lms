import { useCallback, useEffect, useRef, useState } from "react";
import type { UpdateCheckState, UpdateCheckStatus } from "./types";

export function useUpdateCheck(): UpdateCheckState {
  const [status, setStatus] = useState<UpdateCheckStatus>("idle");
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    intervalRef.current = null;
    timeoutRef.current = null;
  }, []);

  const startCheck = useCallback(() => {
    clearTimers();
    setStatus("checking");
    setProgress(0);

    const duration = Math.floor(Math.random() * 7000) + 3000;
    const startTime = Date.now();

    intervalRef.current = setInterval(() => {
      setProgress(Math.min(((Date.now() - startTime) / duration) * 100, 99));
    }, 50);

    timeoutRef.current = setTimeout(() => {
      clearTimers();
      setProgress(100);
      setStatus("success");
    }, duration);
  }, [clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  return { status, progress, isSuccess: status === "success", startCheck };
}
