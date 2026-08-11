import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  materials,
  practicalActivities,
  projectTeamMembers,
  quizzes,
  quizTeamWindows,
  students,
  studyPrograms,
  studentSubjects,
  subjects,
  syllabusWeeks,
} from "../../db/schema";
import type {
  CoursePreviewContent,
  CoursePreviewStudentRow,
  ICoursePreviewRepository,
} from "../../../Domain/repositories/coursePreview/ICoursePreviewRepository";

export class CoursePreviewRepository implements ICoursePreviewRepository {
  constructor(private readonly db: Db) {}

  async listStudents(subjectId: number): Promise<CoursePreviewStudentRow[]> {
    const rows = await this.db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        indexNumber: students.indexNumber,
        enrollmentYear: students.enrollmentYear,
        group: students.grupa,
        direction: students.smer,
        directionLabel: studyPrograms.fullName,
        directionName: studyPrograms.name,
        teamId: projectTeamMembers.team_id,
      })
      .from(studentSubjects)
      .innerJoin(students, eq(students.id, studentSubjects.student_id))
      .leftJoin(studyPrograms, and(
        eq(studyPrograms.facultyId, students.facultyId),
        eq(studyPrograms.shortName, students.smer),
      ))
      .leftJoin(projectTeamMembers, and(
        eq(projectTeamMembers.student_id, students.id),
        eq(projectTeamMembers.subject_id, subjectId),
      ))
      .where(eq(studentSubjects.subject_id, subjectId))
      .orderBy(asc(students.lastName), asc(students.firstName), asc(students.indexNumber));

    return rows.map((student) => ({
      id: student.id,
      label: `${student.firstName} ${student.lastName} (${student.direction} ${student.indexNumber}/${student.enrollmentYear})`,
      group: student.group,
      direction: student.direction,
      directionLabel: student.directionLabel ?? student.directionName ?? student.direction,
      teamId: student.teamId,
    }));
  }

  async loadContent(subjectId: number): Promise<CoursePreviewContent> {
    const [subjectRows, materialRows, quizRows, windowRows, activityRows, weekRows] = await Promise.all([
      this.db.select({ id: subjects.id, name: subjects.name, code: subjects.code, academicYear: subjects.academicYear })
        .from(subjects).where(eq(subjects.id, subjectId)).limit(1),
      this.db.select({
        id: materials.id,
        title: materials.title,
        isPublished: materials.isPublished,
        publishAt: materials.publishAt,
        expiresAt: materials.expiresAt,
      }).from(materials).where(eq(materials.subject_id, subjectId)).orderBy(asc(materials.sortOrder), asc(materials.id)),
      this.db.select({ id: quizzes.id, title: quizzes.title, opensAt: quizzes.opensAt, closesAt: quizzes.closesAt, durationMinutes: quizzes.durationMinutes })
        .from(quizzes).where(eq(quizzes.subject_id, subjectId)).orderBy(asc(quizzes.id)),
      this.db.select({
        quizId: quizTeamWindows.quiz_id,
        teamId: quizTeamWindows.team_id,
        opensAt: quizTeamWindows.opensAt,
        closesAt: quizTeamWindows.closesAt,
      }).from(quizTeamWindows)
        .innerJoin(quizzes, eq(quizzes.id, quizTeamWindows.quiz_id))
        .where(eq(quizzes.subject_id, subjectId)),
      this.db.select({
        id: practicalActivities.id,
        title: practicalActivities.title,
        visibleFrom: practicalActivities.visibleFrom,
        uploadsOpenAt: practicalActivities.uploadsOpenAt,
        uploadsCloseAt: practicalActivities.uploadsCloseAt,
      }).from(practicalActivities).where(eq(practicalActivities.subject_id, subjectId)).orderBy(asc(practicalActivities.id)),
      this.db.select({
        id: syllabusWeeks.id,
        title: syllabusWeeks.title,
        weekNumber: syllabusWeeks.weekNumber,
        materialIds: syllabusWeeks.materialIds,
      }).from(syllabusWeeks).where(eq(syllabusWeeks.subject_id, subjectId)).orderBy(asc(syllabusWeeks.weekNumber)),
    ]);

    return {
      subject: subjectRows[0] ?? null,
      materials: materialRows,
      quizzes: quizRows,
      quizTeamWindows: windowRows,
      activities: activityRows,
      syllabus: weekRows.map((week) => ({
        ...week,
        materialIds: Array.isArray(week.materialIds) ? week.materialIds.filter((id): id is number => typeof id === "number") : [],
      })),
    };
  }
}
