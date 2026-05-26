import { useEffect, useState } from "react";
import type { FormResponse } from "../../../models/FormResponse";

interface UseDetailModalManagerParams {
  response: FormResponse;
  defaultEditing?: boolean;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onSave?: (responseId: number, answers: Record<string, string | string[]>) => Promise<void>;
}

export function useDetailModalManager({
  response,
  defaultEditing,
  onClose,
  onPrev,
  onNext,
  onSave,
}: UseDetailModalManagerParams) {
  const [editing, setEditing] = useState(defaultEditing ?? false);
  const [draft, setDraft] = useState<Record<string, string | string[]>>(() => ({ ...response.answers }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (editing) {
          setEditing(false);
          setDraft({ ...response.answers });
        } else {
          onClose();
        }
      }

      if (!editing && event.key === "ArrowLeft" && onPrev) onPrev();
      if (!editing && event.key === "ArrowRight" && onNext) onNext();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext, editing, response.answers]);

  const setField = (qId: number, value: string | string[]) => {
    setDraft((prev) => ({ ...prev, [qId]: value }));
  };

  const toggleCheckbox = (qId: number, option: string) => {
    const current = (draft[qId] as string[] | undefined) ?? [];
    setDraft((prev) => ({
      ...prev,
      [qId]: current.includes(option) ? current.filter((o) => o !== option) : [...current, option],
    }));
  };

  const startEditing = () => {
    setDraft({ ...response.answers });
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setDraft({ ...response.answers });
  };

  const saveChanges = async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave(response.id, draft);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return {
    editing,
    draft,
    saving,
    setField,
    toggleCheckbox,
    startEditing,
    cancelEditing,
    saveChanges,
  };
}
