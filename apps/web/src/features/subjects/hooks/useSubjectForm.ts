import { useState } from "react";
import { useTranslation } from "react-i18next";
import { subjectService } from "@tapizlabs/sdk/subjects";
import { Subject } from "../../../shared/models/Subject";
import { getCurrentAcademicYear } from "../../../utils/academicYear";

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
  startCreate: () => void;
  startEdit: (s: Subject) => void;
  cancelForm: () => void;
  handleCreate: (onDone: (s: Subject) => void, onError: (msg: string) => void) => Promise<void>;
  handleUpdate: (
    selectedSubjectId: number | undefined,
    onDone: (updated: Subject, wasSelected: boolean) => void,
    onError: (msg: string) => void,
  ) => Promise<void>;
}

export function useSubjectForm(): UseSubjectFormReturn {
  const { t } = useTranslation("common");
  const [formName, setFormName]               = useState("");
  const [formCode, setFormCode]               = useState("");
  const [formAcademicYear, setFormAcademicYear] = useState(DEFAULT_YEAR);
  const [formThreshold, setFormThreshold]     = useState(30);
  const [formSmer, setFormSmer]               = useState("PR");
  const [formSessionTypeLimits, setFormSessionTypeLimits] = useState<Record<string, number>>({});
  const [formLoading, setFormLoading]         = useState(false);
  const [showCreateForm, setShowCreateForm]   = useState(false);
  const [editingSubject, setEditingSubject]   = useState<Subject | null>(null);

  const cancelForm = () => {
    setShowCreateForm(false); setEditingSubject(null);
    setFormName(""); setFormCode(""); setFormAcademicYear(DEFAULT_YEAR);
    setFormThreshold(30); setFormSmer("PR"); setFormSessionTypeLimits({});
  };

  const startCreate = () => {
    setEditingSubject(null); setFormName(""); setFormCode("");
    setFormAcademicYear(DEFAULT_YEAR); setFormThreshold(30); setFormSmer("PR");
    setFormSessionTypeLimits({}); setShowCreateForm(true);
  };

  const startEdit = (s: Subject) => {
    setEditingSubject(s); setFormName(s.name); setFormCode(s.code);
    setFormAcademicYear(s.academicYear || DEFAULT_YEAR);
    setFormThreshold(s.absenceThreshold);
    setFormSessionTypeLimits(s.sessionTypeLimits ?? {});
    setShowCreateForm(false);
  };

  const handleCreate = async (onDone: (s: Subject) => void, onError: (msg: string) => void) => {
    if (!formName.trim() || !formCode.trim() || !formAcademicYear) return;
    setFormLoading(true);
    try {
      const res = await subjectService.create(formName, formCode, formAcademicYear, formThreshold, formSmer, formSessionTypeLimits);
      cancelForm(); onDone(res.data);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      onError(err.response?.data?.message ?? t("common.error"));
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
      const err = e as import("axios").AxiosError<{ message?: string }>;
      onError(err.response?.data?.message ?? t("common.error"));
    } finally { setFormLoading(false); }
  };

  return {
    formName, setFormName, formCode, setFormCode,
    formAcademicYear, setFormAcademicYear,
    formThreshold, setFormThreshold,
    formSmer, setFormSmer,
    formSessionTypeLimits, setFormSessionTypeLimits,
    formLoading, showCreateForm, setShowCreateForm,
    editingSubject, startCreate, startEdit, cancelForm, handleCreate, handleUpdate,
  };
}
