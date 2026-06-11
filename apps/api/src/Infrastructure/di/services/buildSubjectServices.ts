import { AssistantBaseService } from "../../../Application/services/assistant/AssistantBaseService";
import { StudentBaseService } from "../../../Application/services/student/StudentBaseService";
import { SubjectBaseService } from "../../../Application/services/subject/SubjectBaseService";
import { SubjectAssistantService } from "../../../Application/services/subject/SubjectAssistantService";
import { SubjectEnrollmentService } from "../../../Application/services/subject/SubjectEnrollmentService";
import { SubjectService } from "../../../Application/services/subject/SubjectService";
import { PlanDefinitionService } from "../../../Application/services/plan/PlanDefinitionService";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildSubjectServices(r: AppRepositories): Pick<
  AppServices,
  "assistantService" | "studentService" | "subjectService"
> {
  const assistantService = new AssistantBaseService(r.assistantRepo);
  const studentService = new StudentBaseService(r.studentRepo);
  const planDefinitionService = new PlanDefinitionService(r.planDefinitionRepo);
  const subjectBaseSvc = new SubjectBaseService(r.subjectBaseRepo, r.assistantRepo, r.subjectAssistantRepo, planDefinitionService);
  const subjectAssistantSvc = new SubjectAssistantService(r.subjectAssistantRepo, r.subjectBaseRepo);
  const subjectEnrollmentSvc = new SubjectEnrollmentService(
    r.subjectBaseRepo,
    r.subjectEnrollmentRepo,
    r.subjectAssistantRepo,
    r.studentRepo,
  );
  const subjectService = new SubjectService(subjectBaseSvc, subjectAssistantSvc, subjectEnrollmentSvc);

  return { assistantService, studentService, subjectService };
}
