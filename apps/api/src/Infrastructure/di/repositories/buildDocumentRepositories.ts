import type { Db } from "../../db/index";
import { DocumentRepository } from "../../repositories/documents/DocumentRepository";
import { DocumentFolderRepository } from "../../repositories/documents/DocumentFolderRepository";
import { DocumentTemplateRepository } from "../../repositories/documents/DocumentTemplateRepository";
import type { AppRepositories } from "../repositories";

export function buildDocumentRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "documentRepo" | "documentFolderRepo" | "documentTemplateRepo"> {
  return {
    documentRepo: new DocumentRepository(repoDb("DocumentRepository")),
    documentFolderRepo: new DocumentFolderRepository(repoDb("DocumentFolderRepository")),
    documentTemplateRepo: new DocumentTemplateRepository(repoDb("DocumentTemplateRepository")),
  };
}
