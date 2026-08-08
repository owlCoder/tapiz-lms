import type { Db } from "../../db/index";
import { SubjectAssistantBaseRepository } from "../../repositories/subject/SubjectAssistantBaseRepository";
import { SubjectBaseRepository } from "../../repositories/subject/SubjectBaseRepository";
import { SubjectEnrollmentRepository } from "../../repositories/subject/SubjectEnrollmentRepository";
import { EnrollmentQueryRepository } from "../../repositories/subject/EnrollmentQueryRepository";
import { EnrollmentChecker } from "../../repositories/student_subject/EnrollmentChecker";
import { SubjectTemplateRepository } from "../../repositories/subject/SubjectTemplateRepository";
import type { AppRepositories } from "../repositories";

export function buildSubjectRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  | "subjectAssistantRepo"
  | "subjectBaseRepo"
  | "subjectEnrollmentRepo"
  | "enrollmentQueryRepo"
  | "enrollmentChecker"
  | "subjectTemplateRepo"
> {
  return {
    subjectAssistantRepo: new SubjectAssistantBaseRepository(repoDb("SubjectAssistantBaseRepository")),
    subjectBaseRepo: new SubjectBaseRepository(repoDb("SubjectBaseRepository")),
    subjectEnrollmentRepo: new SubjectEnrollmentRepository(repoDb("SubjectEnrollmentRepository")),
    enrollmentQueryRepo: new EnrollmentQueryRepository(repoDb("EnrollmentQueryRepository")),
    enrollmentChecker: new EnrollmentChecker(repoDb("EnrollmentChecker")),
    subjectTemplateRepo: new SubjectTemplateRepository(repoDb("SubjectTemplateRepository")),
  };
}
