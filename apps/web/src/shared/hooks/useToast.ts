import { useSetAtom } from "jotai";
import { useCallback } from "react";
import { toastAtom } from "../../store/toastAtom";

export function useToast(durationMs = 5000) {
  const setToast = useSetAtom(toastAtom);

  const showToast = useCallback((message: string, ok: boolean) => {
    setToast({ message, ok, durationMs });
    setTimeout(() => setToast(null), durationMs);
  }, [setToast, durationMs]);

  return { showToast };
}
