import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../shared/queryKeys";
import { subjectService } from "@stative/sdk/subjects";
import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@stative/sdk/subjects";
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
  formWeeklyHours: Record<string, number>; setFormWeeklyHours: (v: Record<string, number>) => void;
  formStudyProgramId: number | null; setFormStudyProgramId: (v: number | null) => void;
  formMinAttendancePct: number | null; setFormMinAttendancePct: (v: number | null) => void;
  formQrRotateIntervalSec: number | null; setFormQrRotateIntervalSec: (v: number | null) => void;
  formLoading: boolean;
  showCreateForm: boolean; setShowCreateForm: (v: boolean) => void;
  editingSubject: Subject | null;
  /** A new code is written to every year of the course, which keeps the years together. */
  codeForAllYears: boolean; setCodeForAllYears: (v: boolean) => void;
  templateSubjectId: number | null;
  selectedTemplateAssistantIds: Set<number>;
  templateCopyOptions: Required<SubjectTemplateCopyOptions>;
  templatePreview: SubjectTemplatePreview | null;
  templatePreviewLoading: boolean;
  templatePreviewError: boolean;
  retryTemplatePreview: () => void;
  setTemplateCopyOption: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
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
    otherYearIds?: number[],
  ) => Promise<void>;
}

export function useSubjectForm(): UseSubjectFormReturn {
  const { t } = useTranslation("common");
  const { t: tSubjects } = useTranslation("subjects");
  const { resolveApiError } = useApiError();
  const queryClient = useQueryClient();
  const [formName, setFormName]               = useState("");
  const [formCode, setFormCode]               = useState("");
  const [formAcademicYear, setFormAcademicYear] = useState(DEFAULT_YEAR);
  const [formThreshold, setFormThreshold]     = useState(30);
  const [formSmer, setFormSmer]               = useState("PR");
  const [formSessionTypeLimits, setFormSessionTypeLimits] = useState<Record<string, number>>({});
  const [formWeeklyHours, setFormWeeklyHours] = useState<Record<string, number>>({});
  const [formStudyProgramId, setFormStudyProgramId] = useState<number | null>(null);
  const [formMinAttendancePct, setFormMinAttendancePct] = useState<number | null>(null);
  const [formQrRotateIntervalSec, setFormQrRotateIntervalSec] = useState<number | null>(null);
  const [formLoading, setFormLoading]         = useState(false);
  const [showCreateForm, setShowCreateForm]   = useState(false);
  const [editingSubject, setEditingSubject]   = useState<Subject | null>(null);
  const [codeForAllYears, setCodeForAllYears] = useState(true);
  const [templateSubjectId, setTemplateSubjectId] = useState<number | null>(null);
  const [selectedTemplateAssistantIds, setSelectedTemplateAssistantIds] = useState<Set<number>>(new Set());
  const [templatePreview, setTemplatePreview] = useState<SubjectTemplatePreview | null>(null);
  const [templatePreviewLoading, setTemplatePreviewLoading] = useState(false);
  const [templatePreviewError, setTemplatePreviewError] = useState(false);
  const previewRequestId = useRef(0);
  const [templateCopyOptions, setTemplateCopyOptions] = useState<Required<SubjectTemplateCopyOptions>>({
    copySyllabus: false, copyScoreSheet: true, copyQuizzes: false, copyForms: false,
    copyMaterials: false, copyPostTemplates: false, shiftDeadlines: true,
  });

  const loadTemplatePreview = useCallback((subjectId: number, academicYear: string) => {
    const requestId = ++previewRequestId.current;
    if (!academicYear) return;
    setTemplatePreviewLoading(true);
    setTemplatePreviewError(false);
    void subjectService.previewTemplate(subjectId, academicYear)
      .then((preview) => {
        if (previewRequestId.current === requestId) setTemplatePreview(preview);
      })
      .catch(() => {
        if (previewRequestId.current === requestId) {
          setTemplatePreview(null);
          setTemplatePreviewError(true);
        }
      })
      .finally(() => {
        if (previewRequestId.current === requestId) setTemplatePreviewLoading(false);
      });
  }, []);

  const resetTemplate = () => {
    ++previewRequestId.current;
    setTemplateSubjectId(null);
    setSelectedTemplateAssistantIds(new Set());
    setTemplatePreview(null);
    setTemplatePreviewLoading(false);
    setTemplatePreviewError(false);
    setTemplateCopyOptions({ copySyllabus: false, copyScoreSheet: true, copyQuizzes: false, copyForms: false, copyMaterials: false, copyPostTemplates: false, shiftDeadlines: true });
  };

  const cancelForm = () => {
    setShowCreateForm(false); setEditingSubject(null);
    setFormName(""); setFormCode(""); setFormAcademicYear(DEFAULT_YEAR);
    setFormThreshold(30); setFormSmer("PR"); setFormSessionTypeLimits({});
    setFormWeeklyHours({});
    setFormStudyProgramId(null);
    setFormMinAttendancePct(null);
    setFormQrRotateIntervalSec(null);
    resetTemplate();
  };

  const startCreate = () => {
    setEditingSubject(null); setFormName(""); setFormCode("");
    setFormAcademicYear(DEFAULT_YEAR); setFormThreshold(30); setFormSmer("PR");
    setFormSessionTypeLimits({}); setFormWeeklyHours({}); setFormStudyProgramId(null); setFormMinAttendancePct(null); setFormQrRotateIntervalSec(null); setShowCreateForm(true);
    resetTemplate();
  };

  const startEdit = (s: Subject) => {
    setCodeForAllYears(true);
    setEditingSubject(s); setFormName(s.name); setFormCode(s.code);
    setFormAcademicYear(s.academicYear || DEFAULT_YEAR);
    setFormThreshold(s.absenceThreshold);
    setFormSessionTypeLimits(s.sessionTypeLimits ?? {});
    setFormWeeklyHours(s.weeklyHours ?? {});
    setFormStudyProgramId(s.studyProgramId ?? null);
    setFormMinAttendancePct(s.minAttendancePct ?? null);
    setFormQrRotateIntervalSec(s.qrRotateIntervalSec ?? null);
    setShowCreateForm(false);
    resetTemplate();
  };

  // Prefills name/code/threshold/smer/limits from the picked subject; academic year stays at the
  // current default rather than the template's (old) year, so a copied subject lands in the new year.
  const applyTemplate = (subject: Subject | null) => {
    if (!subject) { resetTemplate(); return; }
    setTemplateSubjectId(subject.id);
    setSelectedTemplateAssistantIds(new Set());
    setFormName(subject.name);
    setFormCode(subject.code);
    setFormThreshold(subject.absenceThreshold);
    setFormSmer(subject.smer ?? "PR");
    setFormSessionTypeLimits(subject.sessionTypeLimits ?? {});
    setFormWeeklyHours(subject.weeklyHours ?? {});
    setFormStudyProgramId(subject.studyProgramId ?? null);
    setFormMinAttendancePct(subject.minAttendancePct ?? null);
    setFormQrRotateIntervalSec(subject.qrRotateIntervalSec ?? null);
    loadTemplatePreview(subject.id, formAcademicYear);
  };

  const setAcademicYear = (academicYear: string) => {
    setFormAcademicYear(academicYear);
    if (templateSubjectId !== null) loadTemplatePreview(templateSubjectId, academicYear);
  };

  const toggleTemplateAssistant = (assistantId: number) => {
    setSelectedTemplateAssistantIds((prev) => {
      const next = new Set(prev);
      if (next.has(assistantId)) next.delete(assistantId); else next.add(assistantId);
      return next;
    });
  };

  const setTemplateCopyOption = (key: keyof SubjectTemplateCopyOptions, value: boolean) => {
    setTemplateCopyOptions((previous) => ({ ...previous, [key]: value }));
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
          Array.from(selectedTemplateAssistantIds), formSmer, formSessionTypeLimits, templateCopyOptions.copyMaterials, formMinAttendancePct, templateCopyOptions,
        );
        cancelForm(); onDone(res.data.subject);
        if (res.data.columnCloneIncomplete) onWarning?.(tSubjects("form.templateCloneIncomplete", { count: res.data.clonedColumnCount }));
      } else {
        const res = await subjectService.create(formName, formCode, formAcademicYear, formThreshold, formSmer, formSessionTypeLimits, formMinAttendancePct, formWeeklyHours, formStudyProgramId, formQrRotateIntervalSec);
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
    otherYearIds: number[] = [],
  ) => {
    if (!editingSubject) return;
    setFormLoading(true);
    try {
      const res = await subjectService.update(editingSubject.id, {
        name: formName, code: formCode, academicYear: formAcademicYear,
        absenceThreshold: formThreshold, sessionTypeLimits: formSessionTypeLimits,
        weeklyHours: formWeeklyHours,
        studyProgramId: formStudyProgramId,
        minAttendancePct: formMinAttendancePct,
        qrRotateIntervalSec: formQrRotateIntervalSec,
      });
      if (codeForAllYears && formCode !== editingSubject.code) {
        for (const id of otherYearIds) await subjectService.update(id, { code: formCode });
        void queryClient.invalidateQueries({ queryKey: qk.subjects() });
      }
      cancelForm(); onDone(res.data, selectedSubjectId === editingSubject.id);
    } catch (e) {
      onError(resolveApiError(e, t("common.error")));
    } finally { setFormLoading(false); }
  };

  return {
    formName, setFormName, formCode, setFormCode,
    formAcademicYear, setFormAcademicYear: setAcademicYear,
    formThreshold, setFormThreshold,
    formSmer, setFormSmer,
    formSessionTypeLimits, setFormSessionTypeLimits,
    formWeeklyHours, setFormWeeklyHours,
    formStudyProgramId, setFormStudyProgramId,
    formMinAttendancePct, setFormMinAttendancePct,
    formQrRotateIntervalSec, setFormQrRotateIntervalSec,
    formLoading, showCreateForm, setShowCreateForm,
    editingSubject, codeForAllYears, setCodeForAllYears, templateSubjectId, selectedTemplateAssistantIds,
    templateCopyOptions, templatePreview, templatePreviewLoading, templatePreviewError,
    retryTemplatePreview: () => {
      if (templateSubjectId !== null) loadTemplatePreview(templateSubjectId, formAcademicYear);
    }, setTemplateCopyOption,
    applyTemplate, toggleTemplateAssistant,
    startCreate, startEdit, cancelForm, handleCreate, handleUpdate,
  };
}
