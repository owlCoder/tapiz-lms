import type { Db } from "../../db/index";
import { DocumentRepository } from "../../repositories/documents/DocumentRepository";
import { DocumentFolderRepository } from "../../repositories/documents/DocumentFolderRepository";
import type { AppRepositories } from "../repositories";

export function buildDocumentRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "documentRepo" | "documentFolderRepo"> {
  return {
    documentRepo: new DocumentRepository(repoDb("DocumentRepository")),
    documentFolderRepo: new DocumentFolderRepository(repoDb("DocumentFolderRepository")),
  };
}
