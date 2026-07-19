import { useEffect, useRef } from "react";
import { draftService } from "@tapizlabs/sdk/drafts";

interface AutosaveOptions {
  entityType?: "post" | "material" | "form";
  subjectId: number;
  entityId?: number | null;
  title:     string;
  content:   string;
  enabled:   boolean;
}

export function useDraftAutosave({ entityType = "post", subjectId, entityId, title, content, enabled }: AutosaveOptions) {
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
      // Only mark as saved once the request actually resolves — on failure this key
      // stays unmarked so the next 30s tick retries instead of silently giving up.
      draftService.save(entityType, { title: t, body: ct }, entityId ?? null, subjectId)
        .then(() => { lastSavedRef.current = key; })
        .catch(() => {
          // fire-and-forget — autosave failure is non-critical, will retry next tick
        });
    }, 30_000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enabled, entityType, entityId, subjectId]);
}
