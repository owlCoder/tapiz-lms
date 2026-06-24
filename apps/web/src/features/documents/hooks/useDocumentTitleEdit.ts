import { useCallback, useRef, useState, type RefObject, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/documents";
import { documentKey } from "./useDocument";
import { documentTreeKey } from "./useDocumentTree";
import { useToast } from "../../../shared/hooks/useToast";
import type { DocumentDto } from "../models/DocumentDto";

interface Params {
  documentId: number;
  doc: DocumentDto | undefined;
  editorEditable: boolean;
}

interface Result {
  titleEditing: boolean;
  titleDraft: string;
  titleInputRef: RefObject<HTMLInputElement | null>;
  setTitleDraft: (value: string) => void;
  onTitleDoubleClick: () => void;
  commitTitleRename: () => Promise<void>;
  onTitleKeyDown: (e: ReactKeyboardEvent<HTMLInputElement>) => void;
}

export function useDocumentTitleEdit({ documentId, doc, editorEditable }: Params): Result {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [titleEditing, setTitleEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  const onTitleDoubleClick = () => {
    if (!editorEditable || !doc) return;
    setTitleDraft(doc.title);
    setTitleEditing(true);
    setTimeout(() => {
      titleInputRef.current?.select();
    }, 0);
  };

  const commitTitleRename = useCallback(async () => {
    if (!doc) return;
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== doc.title) {
      try {
        await documentService.update(documentId, { title: trimmed });
        await qc.invalidateQueries({ queryKey: documentKey(documentId) });
        await qc.invalidateQueries({ queryKey: documentTreeKey(doc.subjectId) });
      } catch {
        showToast(t("errors.generic"), false);
      }
    }
    setTitleEditing(false);
  }, [doc, titleDraft, documentId, qc, showToast, t]);

  const onTitleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      void commitTitleRename();
    } else if (e.key === "Escape") {
      setTitleEditing(false);
    }
  };

  return {
    titleEditing,
    titleDraft,
    titleInputRef,
    setTitleDraft,
    onTitleDoubleClick,
    commitTitleRename,
    onTitleKeyDown,
  };
}
