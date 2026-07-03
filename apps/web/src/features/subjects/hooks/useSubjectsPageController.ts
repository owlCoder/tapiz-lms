import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { qk } from "../../../shared/queryKeys";
import type { Subject } from "../../../shared/models/Subject";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiSuccess } from "../../../shared/hooks/useApiSuccess";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { subjectService } from "@tapizlabs/sdk/subjects";
import { mapWithConcurrency } from "../../../utils/concurrency";
import type { AvailableFilters, PanelTab, SubjectTab } from "../types";
import { useSubjectForm } from "./useSubjectForm";
import {
  useActivateSubject,
  useAvailableStudents,
  useDeactivateSubject,
  useEnrollStudent,
  useInactiveSubjects,
  useMySubjects,
  useSubjectStudents,
  useUnenrollStudent,
} from "./useSubjectQueries";

const STUDENTS_PER_PAGE = 10;
const EMPTY_AVAILABLE_FILTERS: AvailableFilters = { smer: "", enrollmentYear: "", search: "" };

type ApiMessageError = AxiosError<{ message?: string }>;

function getErrorMessage(error: unknown, fallback: string) {
  return (error as ApiMessageError).response?.data?.message ?? fallback;
}

export function useSubjectsPageController() {
  const { t } = useTranslation("subjects");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiSuccess } = useApiSuccess();
  const form = useSubjectForm();
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const { data: inactiveSubjects = [] } = useInactiveSubjects();
  const activateSubject = useActivateSubject();
  const deactivateSubject = useDeactivateSubject();
  const enrollStudent = useEnrollStudent();
  const unenrollStudent = useUnenrollStudent();

  const [subjectTab, setSubjectTab] = useState<SubjectTab>("aktivni");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [confirmActivate, setConfirmActivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading] = useState<number | null>(null);
  const [batchEnrollLoading, setBatchEnrollLoading] = useState(false);
  const [batchUnenrollLoading, setBatchUnenrollLoading] = useState(false);
  const [availablePage, setAvailablePage] = useState(1);
  const [enrolledPage, setEnrolledPage] = useState(1);
  const [panelTab, setPanelTab] = useState<PanelTab>("studenti");
  const [availableFilters, setAvailableFilters] = useState<AvailableFilters>(EMPTY_AVAILABLE_FILTERS);
  const debouncedAvailableSearch = useDebounce(availableFilters.search, 1500);
  const subjects = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const { data: enrolledStudents = [], isLoading: loadingEnrolled } = useSubjectStudents(selectedSubject?.id ?? null);
  const availableQueryFilters = useMemo(() => ({
    smer: availableFilters.smer || undefined,
    enrollmentYear: availableFilters.enrollmentYear ? Number(availableFilters.enrollmentYear) : undefined,
    search: debouncedAvailableSearch || undefined,
  }), [availableFilters.enrollmentYear, availableFilters.smer, debouncedAvailableSearch]);
  const { data: availablePageResult, isLoading: loadingAvailable } = useAvailableStudents(
    selectedSubject?.id ?? null,
    availablePage,
    STUDENTS_PER_PAGE,
    availableQueryFilters,
  );

  const invalidateAvailableStudents = useCallback(() => {
    if (!selectedSubject) return;
    queryClient.invalidateQueries({
      queryKey: qk.availableStudents(selectedSubject.id, availablePage, STUDENTS_PER_PAGE, availableQueryFilters),
    });
  }, [availablePage, availableQueryFilters, queryClient, selectedSubject]);

  const handleHover = (subjectId: number) => {
    queryClient.prefetchQuery({
      queryKey: qk.subjectStudents(subjectId),
      queryFn: () => subjectService.getStudents(subjectId).then((response) => response.data),
      staleTime: 60_000,
    });
  };

  const handleReorder = useCallback(async (orderedIds: number[]) => {
    try {
      await subjectService.reorder(orderedIds);
      queryClient.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => {
        if (!prev) return prev;
        return prev.map((subject) => {
          const newOrder = orderedIds.indexOf(subject.id);
          return newOrder >= 0 ? { ...subject, sortOrder: newOrder } : subject;
        });
      });
    } catch {
      showToast(t("toasts.orderError"), false);
    }
  }, [queryClient, showToast, t]);

  const handleActivate = () => {
    if (!confirmActivate) return;
    activateSubject.mutate(confirmActivate.id, {
      onSuccess: () => {
        if (selectedSubject?.id === confirmActivate.id) setSelectedSubject(null);
        showToast(t("toasts.activated"), true);
        setConfirmActivate(null);
      },
      onError: (error) => {
        showToast(getErrorMessage(error, t("toasts.activateError")), false);
        setConfirmActivate(null);
      },
    });
  };

  const handleDeactivate = () => {
    if (!confirmDeactivate) return;
    deactivateSubject.mutate(confirmDeactivate.id, {
      onSuccess: () => {
        if (selectedSubject?.id === confirmDeactivate.id) setSelectedSubject(null);
        showToast(t("toasts.deactivated"), true);
        setConfirmDeactivate(null);
      },
      onError: (error) => {
        showToast(getErrorMessage(error, t("toasts.deactivateError")), false);
        setConfirmDeactivate(null);
      },
    });
  };

  const handleEnroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    enrollStudent.mutate({ subjectId: selectedSubject.id, studentId }, {
      onSuccess: () => {
        showToast(t("toasts.studentEnrolled"), true);
        invalidateAvailableStudents();
      },
      onError: (error) => showToast(getErrorMessage(error, t("toasts.bulkEnrollError")), false),
      onSettled: () => setEnrollLoading(null),
    });
  };

  const handleEnrollBulk = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    setBatchEnrollLoading(true);
    try {
      const response = await subjectService.enrollStudentBulk(selectedSubject.id, studentIds);
      queryClient.invalidateQueries({ queryKey: qk.subjectStudents(selectedSubject.id) });
      invalidateAvailableStudents();
      showToast(resolveApiSuccess(response.data, t("toasts.bulkEnrolled", { defaultValue: "" })), true);
    } catch (error) {
      showToast(getErrorMessage(error, t("toasts.bulkEnrollError")), false);
    } finally {
      setBatchEnrollLoading(false);
    }
  };

  const handleUnenroll = (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    unenrollStudent.mutate({ subjectId: selectedSubject.id, studentId }, {
      onSuccess: () => {
        queryClient.setQueryData<StudentSubject[]>(qk.subjectStudents(selectedSubject.id), (prev) => prev?.filter((ss) => ss.student.id !== studentId));
        invalidateAvailableStudents();
        showToast(t("toasts.studentUnenrolled"), true);
      },
      onError: (error) => showToast(getErrorMessage(error, t("toasts.bulkUnenrollError")), false),
      onSettled: () => setEnrollLoading(null),
    });
  };

  const handleBatchUnenroll = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    const subjectId = selectedSubject.id;
    setBatchUnenrollLoading(true);
    // Run every unenroll regardless of individual failures, then report how many succeeded.
    const outcomes = await mapWithConcurrency(studentIds, 4, (studentId) =>
      new Promise<boolean>((resolve) => {
        unenrollStudent.mutate(
          { subjectId, studentId },
          { onSuccess: () => resolve(true), onError: () => resolve(false) },
        );
      }),
    );
    const succeeded = outcomes.filter(Boolean).length;
    queryClient.invalidateQueries({ queryKey: qk.subjectStudents(subjectId) });
    invalidateAvailableStudents();
    setBatchUnenrollLoading(false);
    if (succeeded === studentIds.length) {
      showToast(t("toasts.bulkUnenrolled", { count: succeeded }), true);
    } else if (succeeded > 0) {
      showToast(t("toasts.bulkUnenrolledPartial", { succeeded, total: studentIds.length }), false);
    } else {
      showToast(t("toasts.bulkUnenrollError"), false);
    }
  };

  const handleToggleSelfEnrollment = async (subject: Subject, enabled: boolean) => {
    try {
      const updated = await subjectService.update(subject.id, { allowSelfEnrollment: enabled });
      queryClient.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => prev?.map((item) => item.id === subject.id ? updated.data : item));
      if (selectedSubject?.id === subject.id) setSelectedSubject(updated.data);
      showToast(enabled ? t("toasts.selfEnrollEnabled") : t("toasts.selfEnrollDisabled"), true);
    } catch {
      showToast(t("toasts.selfEnrollError"), false);
    }
  };

  const selectSubject = (subject: Subject) => {
    setSelectedSubject(subject);
    setPanelTab("studenti");
    setEnrolledPage(1);
    setAvailablePage(1);
    setAvailableFilters(EMPTY_AVAILABLE_FILTERS);
  };

  const handleSubjectTabChange = (tab: SubjectTab) => {
    setSubjectTab(tab);
    setSelectedSubject(null);
  };

  const handleSubjectSelect = (subject: Subject) => {
    if (subjectTab === "aktivni") {
      selectSubject(subject);
      return;
    }
    setSelectedSubject(subject);
  };

  const handleAvailableFilterChange = (key: string, value: unknown) => {
    setAvailableFilters((prev) => ({ ...prev, [key]: value as string }));
    setAvailablePage(1);
  };

  const handleSubjectCreated = (subject: Subject) => {
    queryClient.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => [...(prev ?? []), subject]);
    showToast(t("toasts.created"), true);
  };

  const handleSubjectUpdated = (updated: Subject, wasSelected: boolean) => {
    queryClient.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => prev?.map((subject) => subject.id === updated.id ? updated : subject));
    if (wasSelected) setSelectedSubject(updated);
    showToast(t("toasts.updated"), true);
  };

  return {
    t,
    form,
    isLoading,
    subjects,
    inactiveSubjects,
    selectedSubject,
    subjectTab,
    panelTab,
    confirmDeactivate,
    confirmActivate,
    activateSubject,
    deactivateSubject,
    enrolledStudents,
    loadingEnrolled,
    availableStudents: availablePageResult?.data ?? [],
    availableTotalCount: availablePageResult?.total ?? 0,
    availableTotalPages: availablePageResult?.totalPages ?? 1,
    availablePage,
    enrolledPage,
    availableFilters,
    loadingAvailable,
    enrollLoading,
    batchEnrollLoading,
    batchUnenrollLoading,
    showToast,
    setConfirmDeactivate,
    setConfirmActivate,
    setPanelTab,
    setAvailablePage,
    setEnrolledPage,
    handleActivate,
    handleDeactivate,
    handleAvailableFilterChange,
    handleBatchUnenroll,
    handleEnroll,
    handleEnrollBulk,
    handleHover,
    handleReorder,
    handleSubjectCreated,
    handleSubjectSelect,
    handleSubjectTabChange,
    handleSubjectUpdated,
    handleToggleSelfEnrollment,
    handleUnenroll,
    selectSubject,
  };
}
