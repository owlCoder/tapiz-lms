import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { studentService } from "@tapizlabs/sdk/students";
import { BookOpen, User } from "@tapizlabs/ui";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { qk } from "../../../shared/queryKeys";
import { useEnrolledSubjects, useMySubjects } from "../../subjects/hooks/useSubjectQueries";
import type { SearchItem } from "../models/search";

/** Subjects and students the signed-in role can open. Students are found on the server. */
export function useSearchRecords(role: string | undefined, query: string) {
  const isStaff = role === "assistant";
  const isStudent = role === "student";
  const taught = useMySubjects({ enabled: isStaff });
  const enrolled = useEnrolledSubjects({ enabled: isStudent });
  const term = useDebounce(query.trim(), 250);

  const students = useQuery({
    queryKey: qk.searchStudents(term),
    queryFn: () => studentService.getAll(1, 8, term).then((r) => r.data.data),
    enabled: isStaff && term.length >= 2,
    staleTime: 30_000,
  });

  const subjects = isStaff ? taught.data : enrolled.data;

  return useMemo(() => {
    const subjectItems: SearchItem[] = (subjects ?? []).map((subject) => ({
      id: `subject-${subject.id}`,
      kind: "subject",
      label: subject.name,
      detail: subject.code,
      icon: <BookOpen size={16} />,
      to: isStaff ? `${assistantRoutes.courses}?subject=${subject.id}` : `/dashboard?subjectId=${subject.id}`,
    }));
    // The server already matched these, on more than the name: they are not filtered again.
    const studentItems: SearchItem[] = term.length >= 2 ? (students.data ?? []).map((student) => ({
      id: `student-${student.id}`,
      kind: "student",
      label: `${student.firstName} ${student.lastName}`,
      detail: `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`,
      icon: <User size={16} />,
      to: `${assistantRoutes.students}?search=${encodeURIComponent(student.lastName)}`,
    })) : [];
    return { subjects: subjectItems, students: studentItems, searching: students.isFetching };
  }, [subjects, students.data, students.isFetching, term, isStaff]);
}
