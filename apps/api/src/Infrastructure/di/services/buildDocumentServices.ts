import { DocumentService } from "../../../Application/services/documents/DocumentService";
import { DocumentFolderService } from "../../../Application/services/documents/DocumentFolderService";
import { DocumentTemplateService } from "../../../Application/services/documents/DocumentTemplateService";
import { RealtimeTokenService } from "../../../Application/services/realtime/RealtimeTokenService";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildDocumentServices(
  r: AppRepositories,
): Pick<AppServices, "documentService" | "documentFolderService" | "documentTemplateService" | "realtimeTokenService"> {
  return {
    documentService: new DocumentService(r.documentRepo, r.documentFolderRepo, r.subjectAssistantRepo),
    documentFolderService: new DocumentFolderService(r.documentFolderRepo, r.subjectAssistantRepo),
    documentTemplateService: new DocumentTemplateService(
      r.documentTemplateRepo, r.documentRepo, r.documentFolderRepo, r.subjectAssistantRepo,
    ),
    // Stateless and repository-free: it only signs Ably token requests.
    realtimeTokenService: new RealtimeTokenService(),
  };
}
