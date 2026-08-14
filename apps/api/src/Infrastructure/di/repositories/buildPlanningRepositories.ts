import type { Db } from "../../db/index";
import { ExamRepository } from "../../repositories/exam/ExamRepository";
import { ExamPaperRepository } from "../../repositories/exam/ExamPaperRepository";
import { TeamRepository } from "../../repositories/team/TeamRepository";
import { SyllabusRepository } from "../../repositories/syllabus/SyllabusRepository";

export interface PlanningRepositories {
  examRepo:     ExamRepository;
  examPaperRepo: ExamPaperRepository;
  teamRepo:     TeamRepository;
  syllabusRepo: SyllabusRepository;
}

/** Exams / team projects / syllabus plan ("planning" domain area). */
export function buildPlanningRepositories(repoDb: (name: string) => Db): PlanningRepositories {
  return {
    examRepo:     new ExamRepository(repoDb("ExamRepository")),
    examPaperRepo: new ExamPaperRepository(repoDb("ExamPaperRepository")),
    teamRepo:     new TeamRepository(repoDb("TeamRepository")),
    syllabusRepo: new SyllabusRepository(repoDb("SyllabusRepository")),
  };
}
