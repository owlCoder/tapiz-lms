import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { useMySubjects, useSubjectStudents } from "../../subjects/hooks/useSubjectQueries";
import { latestYears } from "../../../shared/models/courses";
import { notificationService } from "@stative/sdk/notifications";
import type { NotificationCategory, NotificationTargetType } from "@stative/sdk/contracts";
import type { RecipientMode, SendNotificationModalManager, SendNotificationModalProps } from "./types";

interface UseSendNotificationModalManagerArgs {
  initialSubjectId?: SendNotificationModalProps["subjectId"];
  initialSubjectName?: SendNotificationModalProps["subjectName"];
}

const targetTypeForCategory: Partial<Record<NotificationCategory, NotificationTargetType>> = {
  GRADES: "grade",
  ASSIGNMENTS: "assignment",
  OFFICE_HOURS: "office_hour",
  EXAMS: "exam",
};

export function useSendNotificationModalManager({
  initialSubjectId,
  initialSubjectName,
}: UseSendNotificationModalManagerArgs): SendNotificationModalManager {
  const { t } = useNamespace("notifications");
  const { data: mySubjects = [] } = useMySubjects();
  const activeSubjects = latestYears(mySubjects.filter((subject) => subject.isActive !== false));

  const [picked, setSubjectId] = useState<number | null>(initialSubjectId ?? null);
  // With a single subject there is nothing to choose.
  const subjectId = picked ?? (activeSubjects.length === 1 ? activeSubjects[0].id : null);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<NotificationCategory>("GENERAL");
  const [targetId, setTargetId] = useState("");
  const [mode, setModeState] = useState<RecipientMode>("all");
  const [selectedStudentId, setSelectedStudentIdState] = useState<number | null>(null);
  const [search, setSearchState] = useState("");
  const [sent, setSent] = useState<number | null>(null);

  const resolvedSubject = subjectId ? activeSubjects.find((subject) => subject.id === subjectId) : null;
  const resolvedSubjectName = initialSubjectName ?? resolvedSubject?.name ?? "";
  const resolvedAcademicYear = resolvedSubject?.academicYear ?? "";

  const { data: enrollment = [], isLoading: studentsLoading } = useSubjectStudents(subjectId);

  const filteredStudents = enrollment.filter((enrolledStudent) => {
    const query = search.toLowerCase();
    return (
      enrolledStudent.student.firstName.toLowerCase().includes(query) ||
      enrolledStudent.student.lastName.toLowerCase().includes(query) ||
      String(enrolledStudent.student.indexNumber).includes(query)
    );
  });

  const chosen = enrollment.find((entry) => entry.student.id === selectedStudentId)?.student;
  const recipients = subjectId === null ? ""
    : mode === "single"
      ? chosen ? `${chosen.firstName} ${chosen.lastName}` : ""
      : studentsLoading ? "" : `${enrollment.length} ${t("modal.studentLabel", { count: enrollment.length })}`;

  const sendMutation = useMutation({
    mutationFn: () =>
      notificationService.send(
        subjectId!,
        message,
        mode === "single" && selectedStudentId ? selectedStudentId : undefined,
        {
          category,
          target: targetTypeForCategory[category] && Number(targetId) > 0
            ? { type: targetTypeForCategory[category], id: Number(targetId) }
            : null,
        },
      ),
    onSuccess: (response) => setSent(response.data.sent),
  });

  const canSend =
    subjectId !== null &&
    message.trim().length > 0 &&
    message.length <= 500 &&
    (category === "GENERAL" || (Number.isInteger(Number(targetId)) && Number(targetId) > 0)) &&
    (mode === "all" || (mode === "single" && selectedStudentId !== null));

  return {
    activeSubjects,
    subjectId,
    mode,
    message,
    category,
    targetId,
    search,
    selectedStudentId,
    sent,
    studentsLoading,
    sendPending: sendMutation.isPending,
    sendError: sendMutation.isError,
    canSend,
    filteredStudents,
    enrolled: enrollment.length,
    recipients,
    resolvedSubjectName,
    resolvedAcademicYear,
    setSubject: (value: number) => {
      setSubjectId(value);
      setSelectedStudentIdState(null);
      setSearchState("");
    },
    setMode: (value: RecipientMode) => {
      setModeState(value);
      setSelectedStudentIdState(null);
      setSearchState("");
    },
    setSearch: setSearchState,
    setMessage,
    setCategory: (value) => {
      setCategory(value);
      setTargetId("");
    },
    setTargetId,
    setSelectedStudentId: setSelectedStudentIdState,
    send: () => sendMutation.mutate(),
  };
}
