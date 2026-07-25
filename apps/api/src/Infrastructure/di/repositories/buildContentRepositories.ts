import type { Db } from "../../db/index";
import { NotificationBaseRepository } from "../../repositories/notification/NotificationBaseRepository";
import { PostRepository } from "../../repositories/post/PostRepository";
import { PostTemplateRepository } from "../../repositories/post/PostTemplateRepository";
import { PostAttachmentRepository } from "../../repositories/post/PostAttachmentRepository";
import { MaterialRepository } from "../../repositories/material/MaterialRepository";
import { MaterialAttachmentRepository } from "../../repositories/material/MaterialAttachmentRepository";
import { MaterialPublicTokenRepository } from "../../repositories/material/MaterialPublicTokenRepository";
import { TodoRepository } from "../../repositories/todo/TodoRepository";
import { NewsRepository } from "../../repositories/news/NewsRepository";
import { AuditRepository } from "../../repositories/audit/AuditRepository";
import { DraftRepository } from "../../repositories/draft/DraftRepository";
import { OfficeHoursRepository } from "../../repositories/officeHours/OfficeHoursRepository";
import { FacultyAnalyticsRepository } from "../../repositories/analytics/FacultyAnalyticsRepository";
import { ActivityLogRepository } from "../../repositories/activityLog/ActivityLogRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";

export function buildContentRepositories(
  repoDb: (name: string) => Db,
  _logger: ILogger,
): Pick<
  AppRepositories,
  | "notificationRepo"
  | "postRepo"
  | "postTemplateRepo"
  | "postAttachmentRepo"
  | "materialRepo"
  | "materialAttachmentRepo"
  | "materialPublicTokenRepo"
  | "todoRepo"
  | "newsRepo"
  | "auditRepo"
  | "draftRepo"
  | "officeHoursRepo"
  | "facultyAnalyticsRepo"
  | "activityLogRepo"
> {
  return {
    notificationRepo: new NotificationBaseRepository(repoDb("NotificationBaseRepository")),
    postRepo: new PostRepository(repoDb("PostRepository")),
    postTemplateRepo: new PostTemplateRepository(repoDb("PostTemplateRepository")),
    postAttachmentRepo: new PostAttachmentRepository(repoDb("PostAttachmentRepository")),
    materialRepo: new MaterialRepository(repoDb("MaterialRepository")),
    materialAttachmentRepo: new MaterialAttachmentRepository(repoDb("MaterialAttachmentRepository")),
    materialPublicTokenRepo: new MaterialPublicTokenRepository(repoDb("MaterialPublicTokenRepository")),
    todoRepo: new TodoRepository(repoDb("TodoRepository")),
    newsRepo: new NewsRepository(repoDb("NewsRepository")),
    auditRepo: new AuditRepository(repoDb("AuditRepository")),
    draftRepo: new DraftRepository(repoDb("DraftRepository")),
    officeHoursRepo: new OfficeHoursRepository(repoDb("OfficeHoursRepository")),
    facultyAnalyticsRepo: new FacultyAnalyticsRepository(repoDb("FacultyAnalyticsRepository")),
    activityLogRepo: new ActivityLogRepository(repoDb("ActivityLogRepository")),
  };
}
