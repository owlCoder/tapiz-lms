import { useEffect, useRef } from "react";
import { draftService } from "../services/draftService";

interface AutosaveOptions {
  subjectId: number;
  entityId?: number | null;
  title:     string;
  content:   string;
  enabled:   boolean;
}

export function usePostDraftAutosave({ subjectId, entityId, title, content, enabled }: AutosaveOptions) {
  const timerRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSavedRef  = useRef("");
  const currentRef    = useRef({ title, content });

  useEffect(() => { currentRef.current = { title, content }; }, [title, content]);

  useEffect(() => {
    if (!enabled) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      const { title: t, content: ct } = currentRef.current;
      const key = `${t}|||${ct}`;
      if (key === lastSavedRef.current) return;
      lastSavedRef.current = key;
      draftService.save("post", { title: t, body: ct }, entityId ?? null, subjectId).catch(() => {
        // fire-and-forget — autosave failure is non-critical
      });
    }, 30_000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enabled, entityId, subjectId]);
}
