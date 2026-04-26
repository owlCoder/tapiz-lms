// Hook managing a single auto-clearing toast notification.
import { useState, useCallback } from "react";

interface ToastState {
  message: string;
  ok: boolean;
  durationMs: number;
}

export function useToast(durationMs = 5000) {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, ok: boolean) => {
    setToast({ message, ok, durationMs });
    setTimeout(() => setToast(null), durationMs);
  }, [durationMs]);

  return { toast, showToast };
}