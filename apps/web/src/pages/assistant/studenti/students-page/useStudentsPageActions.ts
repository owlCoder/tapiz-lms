import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import type { Student } from "../../../../shared/models/Student";
import { useApproveStudent, useCreateStudent, useDeleteStudent, useResetStudentPassword, useUpdateStudent, type AddStudentPayload, type PendingStudent } from "../../../../features/students";

type ResetResult = {
  student: Student;
  temporaryPassword: string;
};

export function useStudentsPageActions() {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const updateStudent = useUpdateStudent();
  const resetPassword = useResetStudentPassword();
  const createStudent = useCreateStudent();
  const approveStudent = useApproveStudent();
  const deleteStudent = useDeleteStudent();

  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const [confirmApprove, setConfirmApprove] = useState<PendingStudent | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PendingStudent | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [resetResult, setResetResult] = useState<ResetResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleResetConfirm = () => {
    if (!confirmStudent) return;
    const student = confirmStudent;

    resetPassword.mutate(student.id, {
      onSuccess: (data) => {
        setConfirmStudent(null);
        setResetResult({ student, temporaryPassword: data.temporaryPassword });
        setCopied(false);
      },
      onError: (error: unknown) => {
        showToast(resolveApiError(error, t("studentsPage.toastResetError")), false);
        setConfirmStudent(null);
      },
    });
  };

  const handleCopyPassword = useCallback(() => {
    if (!resetResult) return;

    navigator.clipboard.writeText(resetResult.temporaryPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [resetResult]);

  const handleEditSave = (data: Partial<Student>) => {
    if (!editStudent) return;

    updateStudent.mutate(
      { id: editStudent.id, data },
      {
        onSuccess: () => {
          showToast(t("studentsPage.toastUpdated"), true);
          setEditStudent(null);
        },
        onError: (error: unknown) => {
          showToast(resolveApiError(error, t("studentsPage.toastUpdateError")), false);
        },
      },
    );
  };

  const handleAddStudent = (data: AddStudentPayload) => {
    createStudent.mutate(data, {
      onSuccess: () => {
        showToast(t("studentsPage.toastAdded"), true);
        setAddStudentOpen(false);
      },
      onError: (error: unknown) => {
        showToast(resolveApiError(error, t("studentsPage.toastAddError")), false);
      },
    });
  };

  const handleApproveConfirm = () => {
    if (!confirmApprove) return;

    approveStudent.mutate(confirmApprove.id, {
      onSuccess: () => {
        showToast(t("studentsPage.approveSuccess"), true);
        setConfirmApprove(null);
      },
      onError: (error: unknown) => {
        showToast(resolveApiError(error, t("studentsPage.approveError")), false);
        setConfirmApprove(null);
      },
    });
  };

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;

    deleteStudent.mutate(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("studentsPage.deleteSuccess"), true);
        setConfirmDelete(null);
      },
      onError: (error: unknown) => {
        showToast(resolveApiError(error, t("studentsPage.deleteError")), false);
        setConfirmDelete(null);
      },
    });
  };

  return {
    updateStudent,
    resetPassword,
    createStudent,
    approveStudent,
    deleteStudent,
    confirmStudent,
    setConfirmStudent,
    confirmApprove,
    setConfirmApprove,
    confirmDelete,
    setConfirmDelete,
    editStudent,
    setEditStudent,
    addStudentOpen,
    setAddStudentOpen,
    resetResult,
    setResetResult,
    copied,
    handleResetConfirm,
    handleCopyPassword,
    handleEditSave,
    handleAddStudent,
    handleApproveConfirm,
    handleDeleteConfirm,
  };
}
