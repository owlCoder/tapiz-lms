import { useState } from "react";
import { useTranslation } from "react-i18next";
import { subjectService } from "@tapizlabs/sdk/subjects";
import { Subject } from "../../../shared/models/Subject";
import { getCurrentAcademicYear } from "../../../utils/academicYear";
import { useApiError } from "../../../shared/hooks/useApiError";

const DEFAULT_YEAR = getCurrentAcademicYear();

interface UseSubjectFormReturn {
  formName: string; setFormName: (v: string) => void;
  formCode: string; setFormCode: (v: string) => void;
  formAcademicYear: string; setFormAcademicYear: (v: string) => void;
  formThreshold: number; setFormThreshold: (v: number) => void;
  formSmer: string; setFormSmer: (v: string) => void;
  formSessionTypeLimits: Record<string, number>; setFormSessionTypeLimits: (v: Record<string, number>) => void;
  formLoading: boolean;
  showCreateForm: boolean; setShowCreateForm: (v: boolean) => void;
  editingSubject: Subject | null;
  templateSubjectId: number | null;
  selectedTemplateAssistantIds: Set<number>;
  applyTemplate: (subject: Subject | null) => void;
  toggleTemplateAssistant: (assistantId: number) => void;
  startCreate: () => void;
  startEdit: (s: Subject) => void;
  cancelForm: () => void;
  handleCreate: (
    onDone: (s: Subject) => void,
    onError: (msg: string) => void,
    onWarning?: (msg: string) => void,
  ) => Promise<void>;
  handleUpdate: (
    selectedSubjectId: number | undefined,
    onDone: (updated: Subject, wasSelected: boolean) => void,
    onError: (msg: string) => void,
  ) => Promise<void>;
}

export function useSubjectForm(): UseSubjectFormReturn {
  const { t } = useTranslation("common");
  const { t: tSubjects } = useTranslation("subjects");
  const { resolveApiError } = useApiError();
  const [formName, setFormName]               = useState("");
  const [formCode, setFormCode]               = useState("");
  const [formAcademicYear, setFormAcademicYear] = useState(DEFAULT_YEAR);
  const [formThreshold, setFormThreshold]     = useState(30);
  const [formSmer, setFormSmer]               = useState("PR");
  const [formSessionTypeLimits, setFormSessionTypeLimits] = useState<Record<string, number>>({});
  const [formLoading, setFormLoading]         = useState(false);
  const [showCreateForm, setShowCreateForm]   = useState(false);
  const [editingSubject, setEditingSubject]   = useState<Subject | null>(null);
  const [templateSubjectId, setTemplateSubjectId] = useState<number | null>(null);
  const [selectedTemplateAssistantIds, setSelectedTemplateAssistantIds] = useState<Set<number>>(new Set());

  const resetTemplate = () => {
    setTemplateSubjectId(null);
    setSelectedTemplateAssistantIds(new Set());
  };

  const cancelForm = () => {
    setShowCreateForm(false); setEditingSubject(null);
    setFormName(""); setFormCode(""); setFormAcademicYear(DEFAULT_YEAR);
    setFormThreshold(30); setFormSmer("PR"); setFormSessionTypeLimits({});
    resetTemplate();
  };

  const startCreate = () => {
    setEditingSubject(null); setFormName(""); setFormCode("");
    setFormAcademicYear(DEFAULT_YEAR); setFormThreshold(30); setFormSmer("PR");
    setFormSessionTypeLimits({}); setShowCreateForm(true);
    resetTemplate();
  };

  const startEdit = (s: Subject) => {
    setEditingSubject(s); setFormName(s.name); setFormCode(s.code);
    setFormAcademicYear(s.academicYear || DEFAULT_YEAR);
    setFormThreshold(s.absenceThreshold);
    setFormSessionTypeLimits(s.sessionTypeLimits ?? {});
    setShowCreateForm(false);
    resetTemplate();
  };

  // Prefills code/threshold/smer/limits from the picked subject — name is intentionally left
  // blank (copying it verbatim would look like a duplicate) and academic year stays at the
  // current default rather than the template's (old) year.
  const applyTemplate = (subject: Subject | null) => {
    if (!subject) { resetTemplate(); return; }
    setTemplateSubjectId(subject.id);
    setSelectedTemplateAssistantIds(new Set());
    setFormCode(subject.code);
    setFormThreshold(subject.absenceThreshold);
    setFormSmer(subject.smer ?? "PR");
    setFormSessionTypeLimits(subject.sessionTypeLimits ?? {});
  };

  const toggleTemplateAssistant = (assistantId: number) => {
    setSelectedTemplateAssistantIds((prev) => {
      const next = new Set(prev);
      if (next.has(assistantId)) next.delete(assistantId); else next.add(assistantId);
      return next;
    });
  };

  const handleCreate = async (
    onDone: (s: Subject) => void,
    onError: (msg: string) => void,
    onWarning?: (msg: string) => void,
  ) => {
    if (!formName.trim() || !formCode.trim() || !formAcademicYear) return;
    setFormLoading(true);
    try {
      if (templateSubjectId !== null) {
        const res = await subjectService.createFromTemplate(
          templateSubjectId, formName, formCode, formAcademicYear, formThreshold,
          Array.from(selectedTemplateAssistantIds), formSmer, formSessionTypeLimits,
        );
        cancelForm(); onDone(res.data.subject);
        if (res.data.columnCloneIncomplete) onWarning?.(tSubjects("form.templateCloneIncomplete", { count: res.data.clonedColumnCount }));
      } else {
        const res = await subjectService.create(formName, formCode, formAcademicYear, formThreshold, formSmer, formSessionTypeLimits);
        cancelForm(); onDone(res.data);
      }
    } catch (e) {
      onError(resolveApiError(e, t("common.error")));
    } finally { setFormLoading(false); }
  };

  const handleUpdate = async (
    selectedSubjectId: number | undefined,
    onDone: (updated: Subject, wasSelected: boolean) => void,
    onError: (msg: string) => void,
  ) => {
    if (!editingSubject) return;
    setFormLoading(true);
    try {
      const res = await subjectService.update(editingSubject.id, {
        name: formName, code: formCode, academicYear: formAcademicYear,
        absenceThreshold: formThreshold, sessionTypeLimits: formSessionTypeLimits,
      });
      cancelForm(); onDone(res.data, selectedSubjectId === editingSubject.id);
    } catch (e) {
      onError(resolveApiError(e, t("common.error")));
    } finally { setFormLoading(false); }
  };

  return {
    formName, setFormName, formCode, setFormCode,
    formAcademicYear, setFormAcademicYear,
    formThreshold, setFormThreshold,
    formSmer, setFormSmer,
    formSessionTypeLimits, setFormSessionTypeLimits,
    formLoading, showCreateForm, setShowCreateForm,
    editingSubject, templateSubjectId, selectedTemplateAssistantIds,
    applyTemplate, toggleTemplateAssistant,
    startCreate, startEdit, cancelForm, handleCreate, handleUpdate,
  };
}
