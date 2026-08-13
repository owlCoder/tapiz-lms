import { useState } from "react";
import type { DocumentTemplateCategory } from "../templates/templateTypes";

export interface DocumentCreateTarget {
  subjectId: number;
  folderId: number | null;
}

export function useDocumentTemplateForm({ open, defaultTitle, defaultTarget, firstSubjectId }: { open: boolean; defaultTitle: string; defaultTarget: DocumentCreateTarget | null; firstSubjectId: number | null }) {
  const [category, setCategory] = useState<DocumentTemplateCategory | "all">("all");
  const [selectedId, setSelectedId] = useState("blank");
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [previouslyOpen, setPreviouslyOpen] = useState(false);
  if (open !== previouslyOpen) {
    setPreviouslyOpen(open);
    if (open) {
      setCategory("all"); setSelectedId("blank"); setTitle(defaultTitle);
      setSubjectId(defaultTarget?.subjectId ?? firstSubjectId); setQuery("");
    }
  }
  return { category, setCategory, selectedId, setSelectedId, title, setTitle, subjectId, setSubjectId, query, setQuery };
}
