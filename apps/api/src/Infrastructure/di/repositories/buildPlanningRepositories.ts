import type { Db } from "../../db/index";
import { ExamRepository } from "../../repositories/exam/ExamRepository";
import { TeamRepository } from "../../repositories/team/TeamRepository";
import { SyllabusRepository } from "../../repositories/syllabus/SyllabusRepository";

export interface PlanningRepositories {
  examRepo:     ExamRepository;
  teamRepo:     TeamRepository;
  syllabusRepo: SyllabusRepository;
}

/** Exams / team projects / syllabus plan ("planning" domain area). */
export function buildPlanningRepositories(repoDb: (name: string) => Db): PlanningRepositories {
  return {
    examRepo:     new ExamRepository(repoDb("ExamRepository")),
    teamRepo:     new TeamRepository(repoDb("TeamRepository")),
    syllabusRepo: new SyllabusRepository(repoDb("SyllabusRepository")),
  };
}
