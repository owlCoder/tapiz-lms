import { AssistantBaseService } from "../../../Application/services/assistant/AssistantBaseService";
import { StudentBaseService } from "../../../Application/services/student/StudentBaseService";
import { SubjectBaseService } from "../../../Application/services/subject/SubjectBaseService";
import { SubjectAssistantService } from "../../../Application/services/subject/SubjectAssistantService";
import { SubjectEnrollmentService } from "../../../Application/services/subject/SubjectEnrollmentService";
import { SubjectService } from "../../../Application/services/subject/SubjectService";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildSubjectServices(
  r: AppRepositories,
  planDefinitionService: IPlanDefinitionService,
): Pick<
  AppServices,
  "assistantService" | "studentService" | "subjectService"
> {
  const assistantService = new AssistantBaseService(r.assistantRepo);
  const studentService = new StudentBaseService(r.studentRepo);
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
