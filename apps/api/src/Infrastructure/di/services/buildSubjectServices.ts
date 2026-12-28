import { AssistantBaseService } from "../../../Application/services/assistant/AssistantBaseService";
import { StudentBaseService } from "../../../Application/services/student/StudentBaseService";
import { SubjectBaseService } from "../../../Application/services/subject/SubjectBaseService";
import { SubjectAssistantService } from "../../../Application/services/subject/SubjectAssistantService";
import { SubjectEnrollmentService } from "../../../Application/services/subject/SubjectEnrollmentService";
import { SubjectService } from "../../../Application/services/subject/SubjectService";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IStorageAdminService } from "../../../Domain/services/storage/IStorageAdminService";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildSubjectServices(
  r: AppRepositories,
  scopeResolver: SubjectScopeResolver,
  fileStorage: IFileStorageProvider,
  storageAdminService: IStorageAdminService,
): Pick<
  AppServices,
  "assistantService" | "studentService" | "subjectService"
> {
  const assistantService = new AssistantBaseService(r.assistantRepo);
  const studentService = new StudentBaseService(r.studentRepo, r.subjectAssistantRepo);
  const subjectBaseSvc = new SubjectBaseService(r.subjectBaseRepo, r.assistantRepo, r.subjectAssistantRepo);
  const subjectAssistantSvc = new SubjectAssistantService(r.subjectAssistantRepo, r.subjectBaseRepo, fileStorage, storageAdminService, scopeResolver);
  const subjectEnrollmentSvc = new SubjectEnrollmentService(
    r.subjectBaseRepo,
    r.subjectEnrollmentRepo,
    r.subjectAssistantRepo,
    r.studentRepo,
  );
  const subjectService = new SubjectService(subjectBaseSvc, subjectAssistantSvc, subjectEnrollmentSvc);

  return { assistantService, studentService, subjectService };
}
