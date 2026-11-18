import { AssistantBaseService } from "../../../Application/services/assistant/AssistantBaseService";
import { StudentBaseService } from "../../../Application/services/student/StudentBaseService";
import { SubjectBaseService } from "../../../Application/services/subject/SubjectBaseService";
import { SubjectAssistantService } from "../../../Application/services/subject/SubjectAssistantService";
import { SubjectEnrollmentService } from "../../../Application/services/subject/SubjectEnrollmentService";
import { SubjectService } from "../../../Application/services/subject/SubjectService";
import { HttpStorageUsageClient } from "../../storage/HttpStorageUsageClient";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildSubjectServices(
  r: AppRepositories,
  planDefinitionService: IPlanDefinitionService,
  scopeResolver: SubjectScopeResolver,
  logger: ILogger,
): Pick<
  AppServices,
  "assistantService" | "studentService" | "subjectService"
> {
  const assistantService = new AssistantBaseService(r.assistantRepo);
  const studentService = new StudentBaseService(r.studentRepo, r.subjectAssistantRepo);
  const subjectBaseSvc = new SubjectBaseService(r.subjectBaseRepo, r.assistantRepo, r.subjectAssistantRepo, planDefinitionService);
  const storageUsageClient = new HttpStorageUsageClient({
    baseUrl: process.env.STORAGE_SERVICE_URL    ?? "",
    secret:  process.env.STORAGE_SERVICE_SECRET ?? "",
  });
  const subjectAssistantSvc = new SubjectAssistantService(r.subjectAssistantRepo, r.subjectBaseRepo, storageUsageClient, scopeResolver, logger);
  const subjectEnrollmentSvc = new SubjectEnrollmentService(
    r.subjectBaseRepo,
    r.subjectEnrollmentRepo,
    r.subjectAssistantRepo,
    r.studentRepo,
  );
  const subjectService = new SubjectService(subjectBaseSvc, subjectAssistantSvc, subjectEnrollmentSvc);

  return { assistantService, studentService, subjectService };
}
