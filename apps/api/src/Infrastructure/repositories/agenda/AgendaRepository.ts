import { and, asc, eq, gte, isNotNull, lt, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  activitySubmissions,
  examRegistrations,
  examTerms,
  formResponses,
  forms,
  officeHoursBookings,
  officeHoursSlots,
  practicalActivities,
  quizAttempts,
  quizzes,
  sessions,
  students,
  studentSubjects,
  subjects,
  studyPrograms,
  studentGroups,
  timetableEntries,
  timetableVersions,
} from "../../db/schema";
import type { AgendaItemDto } from "../../../Domain/dto/agenda/AgendaDto";
import type { AgendaTimetableEntry, IAgendaRepository } from "../../../Domain/repositories/agenda/IAgendaRepository";
import { groupNumber } from "../../../Application/services/timetable/pdfGroupLabel";

/**
 * Reads every agenda category in a bounded number of indexed queries. Every subject-backed
 * query joins `student_subjects`, making enrollment the authorization and tenancy boundary.
 */
export class AgendaRepository implements IAgendaRepository {
  constructor(private readonly db: Db) {}

  async findStudentItems(studentId: number, start: Date, end: Date): Promise<AgendaItemDto[]> {
    const [quizRows, practicalRows, formRows, examRows, bookingRows, sessionRows] = await Promise.all([
      this.db.select({ quiz: quizzes, subjectName: subjects.name, submitted: sql<boolean>`EXISTS (SELECT 1 FROM ${quizAttempts} WHERE ${quizAttempts.quiz_id} = ${quizzes.id} AND ${quizAttempts.student_id} = ${studentId} AND ${quizAttempts.submittedAt} IS NOT NULL)` })
        .from(quizzes)
        .innerJoin(subjects, eq(quizzes.subject_id, subjects.id))
        .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, quizzes.subject_id), eq(studentSubjects.student_id, studentId)))
        .where(or(
          and(isNotNull(quizzes.opensAt), gte(quizzes.opensAt, start), lt(quizzes.opensAt, end)),
          and(isNotNull(quizzes.closesAt), gte(quizzes.closesAt, start), lt(quizzes.closesAt, end)),
        )),
      this.db.select({ activity: practicalActivities, subjectName: subjects.name, submitted: sql<boolean>`EXISTS (SELECT 1 FROM ${activitySubmissions} WHERE ${activitySubmissions.activity_id} = ${practicalActivities.id} AND ${activitySubmissions.student_id} = ${studentId} AND ${activitySubmissions.submittedAt} IS NOT NULL)` })
        .from(practicalActivities)
        .innerJoin(subjects, eq(practicalActivities.subject_id, subjects.id))
        .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, practicalActivities.subject_id), eq(studentSubjects.student_id, studentId)))
        .where(or(
          and(isNotNull(practicalActivities.uploadsOpenAt), gte(practicalActivities.uploadsOpenAt, start), lt(practicalActivities.uploadsOpenAt, end)),
          and(isNotNull(practicalActivities.uploadsCloseAt), gte(practicalActivities.uploadsCloseAt, start), lt(practicalActivities.uploadsCloseAt, end)),
        )),
      this.db.select({ form: forms, subjectName: subjects.name, responded: sql<boolean>`EXISTS (SELECT 1 FROM ${formResponses} WHERE ${formResponses.formId} = ${forms.id} AND ${formResponses.studentId} = ${studentId} AND ${formResponses.submittedAt} IS NOT NULL)` })
        .from(forms)
        .innerJoin(subjects, eq(forms.subject_id, subjects.id))
        .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, forms.subject_id), eq(studentSubjects.student_id, studentId)))
        .where(and(eq(forms.isActive, true), or(
          and(isNotNull(forms.openAt), gte(forms.openAt, start), lt(forms.openAt, end)),
          and(isNotNull(forms.closeAt), gte(forms.closeAt, start), lt(forms.closeAt, end)),
        ))),
      this.db.select({ term: examTerms, subjectName: subjects.name, registrationId: examRegistrations.id })
        .from(examTerms)
        .innerJoin(subjects, eq(examTerms.subject_id, subjects.id))
        .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, examTerms.subject_id), eq(studentSubjects.student_id, studentId)))
        .leftJoin(examRegistrations, and(eq(examRegistrations.exam_term_id, examTerms.id), eq(examRegistrations.student_id, studentId)))
        .where(and(gte(examTerms.examAt, start), lt(examTerms.examAt, end))),
      this.db.select({ slot: officeHoursSlots, bookingId: officeHoursBookings.id, subjectName: subjects.name })
        .from(officeHoursBookings)
        .innerJoin(officeHoursSlots, eq(officeHoursBookings.slotId, officeHoursSlots.id))
        .leftJoin(subjects, eq(officeHoursSlots.subjectId, subjects.id))
        .where(and(eq(officeHoursBookings.studentId, studentId), eq(officeHoursBookings.status, "confirmed"), gte(officeHoursSlots.startsAt, start), lt(officeHoursSlots.startsAt, end))),
      this.db.select({ session: sessions, subjectName: subjects.name, occurredAt: sql<Date>`COALESCE(${sessions.lastOpenedAt}, ${sessions.createdAt})` })
        .from(sessions)
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, sessions.subject_id), eq(studentSubjects.student_id, studentId)))
        .where(and(
          gte(sql`COALESCE(${sessions.lastOpenedAt}, ${sessions.createdAt})`, start),
          lt(sql`COALESCE(${sessions.lastOpenedAt}, ${sessions.createdAt})`, end),
        )),
    ]);

    return [
      ...quizRows.map(({ quiz, subjectName, submitted }) => ({
        id: `quiz:${quiz.id}`, kind: "quiz" as const, title: quiz.title, subjectId: quiz.subject_id, subjectName,
        startsAt: quiz.opensAt ?? quiz.closesAt!, endsAt: quiz.closesAt,
        status: submitted ? "submitted" as const : (quiz.closesAt && quiz.closesAt <= new Date() ? "closed" as const : (quiz.opensAt && quiz.opensAt <= new Date() ? "open" as const : "upcoming" as const)),
        location: null, target: { type: "quiz" as const, entityId: quiz.id, subjectId: quiz.subject_id },
      })),
      ...practicalRows.map(({ activity, subjectName, submitted }) => ({
        id: `practical:${activity.id}`, kind: "practical" as const, title: activity.title, subjectId: activity.subject_id, subjectName,
        startsAt: activity.uploadsOpenAt ?? activity.uploadsCloseAt!, endsAt: activity.uploadsCloseAt,
        status: submitted ? "submitted" as const : (activity.uploadsCloseAt && activity.uploadsCloseAt <= new Date() ? "closed" as const : (activity.uploadsOpenAt && activity.uploadsOpenAt <= new Date() ? "open" as const : "upcoming" as const)),
        location: null, target: { type: "practical" as const, entityId: activity.id, subjectId: activity.subject_id },
      })),
      ...formRows.map(({ form, subjectName, responded }) => ({
        id: `form:${form.id}`, kind: "form" as const, title: form.title, subjectId: form.subject_id!, subjectName,
        startsAt: form.openAt ?? form.closeAt!, endsAt: form.closeAt,
        status: responded ? "responded" as const : (form.closeAt && form.closeAt <= new Date() ? "closed" as const : (form.openAt && form.openAt <= new Date() ? "open" as const : "upcoming" as const)),
        location: null, target: { type: "form" as const, entityId: form.id, subjectId: form.subject_id! },
      })),
      ...examRows.map(({ term, subjectName, registrationId }) => ({
        id: `exam:${term.id}`, kind: "exam" as const, title: term.name, subjectId: term.subject_id, subjectName,
        startsAt: term.examAt, endsAt: null, status: registrationId ? "registered" as const : "upcoming" as const,
        location: term.location || null, target: { type: "exam" as const, entityId: term.id, subjectId: term.subject_id },
      })),
      ...bookingRows.map(({ slot, bookingId, subjectName }) => ({
        id: `office_hours:${bookingId}`, kind: "office_hours" as const, title: "Office hours", subjectId: slot.subjectId, subjectName,
        startsAt: slot.startsAt, endsAt: slot.endsAt, status: "registered" as const,
        location: slot.location || null, target: { type: "office_hours" as const, entityId: slot.id, subjectId: slot.subjectId },
      })),
      ...sessionRows.map(({ session, subjectName, occurredAt }) => ({
        id: `lecture:${session.id}:${occurredAt.toISOString()}`, kind: "lecture" as const, title: `${subjectName} · ${session.sessionType}`,
        subjectId: session.subject_id, subjectName, startsAt: occurredAt, endsAt: null, status: "completed" as const,
        location: null, target: { type: "lecture" as const, entityId: session.id, subjectId: session.subject_id },
      })),
    ];
  }

  async findStudentTimetable(studentId: number): Promise<AgendaTimetableEntry[]> {
    const rows = await this.db.select({
      id: timetableEntries.id, subjectId: timetableEntries.subjectId, subjectName: subjects.name,
      dayOfWeek: timetableEntries.dayOfWeek, startTime: timetableEntries.startTime, endTime: timetableEntries.endTime,
      sessionType: timetableEntries.sessionType, groupLabel: timetableEntries.groupLabel, parityWeek: timetableEntries.parityWeek,
      studentGroupName: studentGroups.name, studentGroupNumber: students.grupa,
    })
      .from(timetableEntries)
      .innerJoin(timetableVersions, and(eq(timetableEntries.versionId, timetableVersions.id), eq(timetableVersions.status, "published")))
      .innerJoin(subjects, eq(timetableEntries.subjectId, subjects.id))
      .innerJoin(students, eq(students.id, studentId))
      .innerJoin(studyPrograms, and(eq(studyPrograms.id, timetableVersions.studyProgramId), eq(studyPrograms.facultyId, students.facultyId)))
      .leftJoin(studentGroups, eq(studentGroups.id, timetableEntries.studentGroupId))
      .innerJoin(studentSubjects, and(eq(studentSubjects.subject_id, timetableEntries.subjectId), eq(studentSubjects.student_id, studentId)))
      .where(and(
        eq(timetableVersions.facultyId, students.facultyId),
        eq(timetableVersions.academicYear, subjects.academicYear),
        eq(studyPrograms.shortName, students.smer),
        eq(subjects.smer, students.smer),
      ))
      .orderBy(asc(timetableEntries.dayOfWeek), asc(timetableEntries.startTime));
    return rows.filter((entry) => timetableEntryVisibleToStudent(entry.sessionType, entry.groupLabel, entry.studentGroupName, entry.studentGroupNumber));
  }
}

/** Conservative legacy-group compatibility: unparseable exercise labels are never shown. */
function timetableEntryVisibleToStudent(sessionType: string, groupLabel: string, structuredGroupName: string | null, grupa: number | null): boolean {
  if (sessionType === "lecture" || (groupLabel.trim() === "" && (structuredGroupName?.trim() ?? "") === "")) return true;
  if (grupa == null) return false;
  const expected = String(grupa);
  const tokens = (groupLabel.includes(",") ? groupLabel.split(",") : [structuredGroupName ?? groupLabel]).map(groupNumber);
  return tokens.every((token) => /^\d+[\p{L}]?$/u.test(token)) && tokens.includes(expected);
}
