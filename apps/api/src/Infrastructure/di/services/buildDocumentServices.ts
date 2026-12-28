import { DocumentService } from "../../../Application/services/documents/DocumentService";
import { DocumentFolderService } from "../../../Application/services/documents/DocumentFolderService";
import { DocumentTemplateService } from "../../../Application/services/documents/DocumentTemplateService";
import { DocumentContentGateway } from "../../../Application/services/documents/DocumentContentGateway";
import { DocumentContentGcService } from "../../../Application/services/documents/DocumentContentGcService";
import { StorageDocumentContentStore } from "../../storage/StorageDocumentContentStore";
import type { HttpFileStorageService } from "../../storage/HttpFileStorageService";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildDocumentServices(
  r: AppRepositories,
  logger: ILogger,
  storageService: HttpFileStorageService,
  scopeResolver: SubjectScopeResolver,
): Pick<AppServices, "documentService" | "documentFolderService" | "documentTemplateService" | "documentContentGcService"> {
  // Without a storage service (local runs, tests) or with storage switched off, new bodies stay
  // inline in `documents.content`; bodies already in storage are unavailable and read-only.
  const store = new StorageDocumentContentStore(storageService, scopeResolver, !!process.env.STORAGE_SERVICE_URL && !storageService.disabled);
  const content = new DocumentContentGateway(store, logger);
  return {
    documentService: new DocumentService(r.documentRepo, r.documentFolderRepo, r.subjectAssistantRepo, content),
    documentFolderService: new DocumentFolderService(r.documentFolderRepo, r.subjectAssistantRepo),
    documentTemplateService: new DocumentTemplateService(
      r.documentTemplateRepo, r.documentRepo, r.documentFolderRepo, r.subjectAssistantRepo, content,
    ),
    documentContentGcService: new DocumentContentGcService(r.documentRepo, store, logger),
  };
}
