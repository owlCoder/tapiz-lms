import type { AppRepositories } from "../repositories";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import type { ITeamService } from "../../../Domain/services/team/ITeamService";
import type { ISyllabusService } from "../../../Domain/services/syllabus/ISyllabusService";
import { ExamService } from "../../../Application/services/exam/ExamService";
import { TeamService } from "../../../Application/services/team/TeamService";
import { SyllabusService } from "../../../Application/services/syllabus/SyllabusService";

export interface PlanningServices {
  examService:     IExamService;
  teamService:     ITeamService;
  syllabusService: ISyllabusService;
}

/** Exams / team projects / syllabus plan ("planning" domain area). */
export function buildPlanningServices(r: AppRepositories): PlanningServices {
  return {
    examService:     new ExamService(r.examRepo, r.subjectAssistantRepo, r.enrollmentChecker),
    teamService:     new TeamService(r.teamRepo, r.subjectAssistantRepo, r.enrollmentChecker),
    syllabusService: new SyllabusService(r.syllabusRepo, r.subjectAssistantRepo, r.enrollmentChecker),
  };
}
