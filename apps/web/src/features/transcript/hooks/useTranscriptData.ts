import { useMemo, useState } from "react";
import { useEnrolledSubjects } from "../../subjects";
import { useStudentScoreSubjects } from "../../scoresheet";
import { useMyAllAttendance } from "../../attendance";
import { useMyExamTerms } from "../../exams";
import type { TranscriptSubjectRow, TranscriptSummary } from "../models";

export function useTranscriptData() {
  const { data: subjects = [], isLoading: subjectsLoading } = useEnrolledSubjects();
  const { data: scoreSubjects = [], isLoading: scoreLoading } = useStudentScoreSubjects();
  const { data: attendanceSubjects = [], isLoading: attendanceLoading } = useMyAllAttendance();
  const { data: examTerms = [], isLoading: examsLoading } = useMyExamTerms();

  const isLoading = subjectsLoading || scoreLoading || attendanceLoading || examsLoading;
  const [now] = useState(() => Date.now());

  const rows = useMemo<TranscriptSubjectRow[]>(() => {
    const sheetCountBySubject = new Map(scoreSubjects.map((g) => [g.subject.id, g.sheets.length]));
    const attendanceBySubject = new Map(attendanceSubjects.map((a) => [a.subjectId, a]));

    return subjects.map((subject) => {
      const attendance = attendanceBySubject.get(subject.id);
      const subjectExams = examTerms.filter((t) => t.subjectId === subject.id);
      return {
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        sheetCount: sheetCountBySubject.get(subject.id) ?? 0,
        attendedAllTime: attendance?.attendedAllTime ?? 0,
        totalSessionsAllTime: attendance?.totalSessionsAllTime ?? 0,
        exams: {
          registered: subjectExams.filter((t) => t.isRegistered).length,
          passed: subjectExams.filter((t) => t.isRegistered && new Date(t.examAt).getTime() < now).length,
          upcoming: subjectExams.filter((t) => t.isRegistered && new Date(t.examAt).getTime() >= now).length,
        },
      };
    });
  }, [subjects, scoreSubjects, attendanceSubjects, examTerms, now]);

  const summary = useMemo<TranscriptSummary>(() => {
    const overallAttendedAllTime = rows.reduce((sum, r) => sum + r.attendedAllTime, 0);
    const overallTotalSessionsAllTime = rows.reduce((sum, r) => sum + r.totalSessionsAllTime, 0);
    return {
      subjectsCount: rows.length,
      sheetsCount: rows.reduce((sum, row) => sum + row.sheetCount, 0),
      overallAttendedAllTime,
      overallTotalSessionsAllTime,
    };
  }, [rows]);

  return { rows, summary, isLoading };
}
