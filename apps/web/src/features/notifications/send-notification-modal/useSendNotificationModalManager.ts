import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useMySubjects, useSubjectStudents } from "../../subjects/hooks/useSubjectQueries";
import { notificationService } from "@tapizlabs/sdk/resources/notifications/notificationService";
import type { RecipientMode, SendNotificationModalManager, SendNotificationModalProps } from "./types";

interface UseSendNotificationModalManagerArgs {
  initialSubjectId?: SendNotificationModalProps["subjectId"];
  initialSubjectName?: SendNotificationModalProps["subjectName"];
}

export function useSendNotificationModalManager({
  initialSubjectId,
  initialSubjectName,
}: UseSendNotificationModalManagerArgs): SendNotificationModalManager {
  const { data: mySubjects = [] } = useMySubjects();
  const activeSubjects = mySubjects.filter((subject) => subject.isActive !== false);

  const [subjectId, setSubjectId] = useState<number | null>(initialSubjectId ?? null);
  const [message, setMessage] = useState("");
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

  const sendMutation = useMutation({
    mutationFn: () =>
      notificationService.send(
        subjectId!,
        message,
        mode === "single" && selectedStudentId ? selectedStudentId : undefined,
      ),
    onSuccess: (response) => setSent(response.data.sent),
  });

  const canSend =
    subjectId !== null &&
    message.trim().length > 0 &&
    message.length <= 500 &&
    (mode === "all" || (mode === "single" && selectedStudentId !== null));

  return {
    activeSubjects,
    subjectId,
    mode,
    message,
    search,
    selectedStudentId,
    sent,
    studentsLoading,
    sendPending: sendMutation.isPending,
    sendError: sendMutation.isError,
    canSend,
    filteredStudents,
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
    setSelectedStudentId: setSelectedStudentIdState,
    send: () => sendMutation.mutate(),
  };
}

