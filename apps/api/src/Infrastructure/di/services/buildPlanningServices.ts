import type { AppRepositories } from "../repositories";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import type { ITeamService } from "../../../Domain/services/team/ITeamService";
import type { ISyllabusService } from "../../../Domain/services/syllabus/ISyllabusService";
import { ExamService } from "../../../Application/services/exam/ExamService";
import { TeamService } from "../../../Application/services/team/TeamService";
import { SyllabusService } from "../../../Application/services/syllabus/SyllabusService";
import { StudentSheetQueryService } from "../../../Application/services/scoresheet/StudentSheetQueryService";

export interface PlanningServices {
  examService:     IExamService;
  teamService:     ITeamService;
  syllabusService: ISyllabusService;
}

/** Exams / team projects / syllabus plan ("planning" domain area). */
export function buildPlanningServices(r: AppRepositories): PlanningServices {
  // ExamService reads student sheet views for eligibility gates. A second (stateless)
  // StudentSheetQueryService instance keeps this builder independent of buildAcademicServices.
  const studentSheetQuery = new StudentSheetQueryService(r.studentSheetQueryRepo, r.sheetBaseRepo, r.subjectEnrollmentRepo);
  return {
    examService:     new ExamService(
      r.examRepo,
      r.examPaperRepo,
      r.questionBankRepo,
      r.questionRepo,
      r.subjectAssistantRepo,
      r.enrollmentChecker,
      studentSheetQuery,
    ),
    teamService:     new TeamService(r.teamRepo, r.subjectAssistantRepo, r.enrollmentChecker, r.columnRepo),
    syllabusService: new SyllabusService(r.syllabusRepo, r.subjectAssistantRepo, r.enrollmentChecker),
  };
}
