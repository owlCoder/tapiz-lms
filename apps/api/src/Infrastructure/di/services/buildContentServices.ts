import { NotificationBaseService } from "../../../Application/services/notification/NotificationBaseService";
import { PostBaseService } from "../../../Application/services/post/PostBaseService";
import { PostAttachmentService } from "../../../Application/services/post/PostAttachmentService";
import { PostService } from "../../../Application/services/post/PostService";
import { PostTemplateService } from "../../../Application/services/post/PostTemplateService";
import { MaterialBaseService } from "../../../Application/services/material/MaterialBaseService";
import { MaterialAttachmentService } from "../../../Application/services/material/MaterialAttachmentService";
import { MaterialPublicTokenService } from "../../../Application/services/material/MaterialPublicTokenService";
import { MaterialService } from "../../../Application/services/material/MaterialService";
import { MaterialArchiveService } from "../../../Application/services/material/MaterialArchiveService";
import { ActivityLogService } from "../../../Application/services/activityLog/ActivityLogService";
import { TodoService } from "../../../Application/services/todo/TodoService";
import { NewsService } from "../../../Application/services/news/NewsService";
import { AuditService } from "../../../Application/services/audit/AuditService";
import { DraftService } from "../../../Application/services/draft/DraftService";
import { OfficeHoursService } from "../../../Application/services/officeHours/OfficeHoursService";
import { FacultyAnalyticsService } from "../../../Application/services/analytics/FacultyAnalyticsService";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

import { SubjectAccessGuard } from "../../../Application/services/shared/SubjectAccessGuard";

export function buildContentServices(
  r: AppRepositories,
  logger: ILogger,
  storageService: IFileStorageProvider,
  scopeResolver: SubjectScopeResolver,
): Pick<
  AppServices,
  | "notificationService"
  | "postService"
  | "postTemplateService"
  | "materialService"
  | "materialArchiveService"
  | "materialPublicTokenService"
  | "todoService"
  | "newsService"
  | "auditService"
  | "draftService"
  | "officeHoursService"
  | "facultyAnalyticsService"
  | "activityLogService"
> {
  const notificationService = new NotificationBaseService(r.notificationRepo, r.enrollmentQueryRepo, r.subjectAssistantRepo, r.enrollmentChecker);
  const activityLogService = new ActivityLogService(r.activityLogRepo);
  const subjectAccess = new SubjectAccessGuard(r.subjectAssistantRepo, r.enrollmentChecker);
  const postService = new PostService(
    new PostBaseService(r.postRepo, r.subjectAssistantRepo, subjectAccess),
    new PostAttachmentService(r.postRepo, r.postAttachmentRepo, storageService, logger, scopeResolver, subjectAccess),
    notificationService,
    activityLogService,
  );
  const postTemplateService = new PostTemplateService(r.postTemplateRepo, r.subjectAssistantRepo);
  // Shared so the attachment service applies exactly the same subject-read rule as the listings
  // before it mints a signed download URL.
  const materialBaseService = new MaterialBaseService(
    r.materialRepo,
    r.subjectAssistantRepo,
    r.subjectEnrollmentRepo,
  );
  const materialService = new MaterialService(
    materialBaseService,
    new MaterialAttachmentService(
      r.materialRepo, r.materialAttachmentRepo, storageService, logger, scopeResolver, materialBaseService,
    ),
    notificationService,
    activityLogService,
  );
  const materialArchiveService = new MaterialArchiveService(
    r.materialRepo,
    r.subjectAssistantRepo,
    r.enrollmentChecker,
    storageService,
    scopeResolver,
    logger,
  );
  const materialPublicTokenService = new MaterialPublicTokenService(
    r.materialRepo,
    r.materialAttachmentRepo,
    r.materialPublicTokenRepo,
    storageService,
    logger,
    scopeResolver,
  );
  const todoService = new TodoService(r.todoRepo);
  const newsService = new NewsService(r.newsRepo);
  const auditService = new AuditService(r.auditRepo);
  const draftService = new DraftService(r.draftRepo);
  const officeHoursService = new OfficeHoursService(r.officeHoursRepo);
  const facultyAnalyticsService = new FacultyAnalyticsService(r.facultyAnalyticsRepo);

  return {
    notificationService,
    postService,
    postTemplateService,
    materialService,
    materialArchiveService,
    materialPublicTokenService,
    todoService,
    newsService,
    auditService,
    draftService,
    officeHoursService,
    facultyAnalyticsService,
    activityLogService,
  };
}
